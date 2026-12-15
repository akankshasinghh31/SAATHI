using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using saathi_backend.Data;
using saathi_backend.DTOs;
using saathi_backend.Models;
using saathi_backend.Services;

namespace saathi_backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly PasswordService _passwordService;
    private readonly TokenService _tokenService;
    private readonly string _officerInviteCode;

    public AuthController(
        AppDbContext context,
        PasswordService passwordService,
        TokenService tokenService,
        IConfiguration configuration)
    {
        _context = context;
        _passwordService = passwordService;
        _tokenService = tokenService;
        _officerInviteCode = configuration["OfficerInviteCode"] ?? "SAATHI-OFFICER-2026";
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        string fullName = request.FullName?.Trim() ?? string.Empty;
        string email = request.Email?.Trim().ToLowerInvariant() ?? string.Empty;
        string password = request.Password ?? string.Empty;
        string phone = request.PhoneNumber?.Trim() ?? string.Empty;
        bool wantsAdmin = string.Equals(request.Role?.Trim(), "Admin", StringComparison.OrdinalIgnoreCase);

        if (string.IsNullOrWhiteSpace(fullName) || string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return BadRequest(new { message = "Full name, email, and password are required." });
        }

        if (!new EmailAddressAttribute().IsValid(email))
        {
            return BadRequest(new { message = "Please provide a valid email address." });
        }

        if (password.Length < 8)
        {
            return BadRequest(new { message = "Password must contain at least 8 characters." });
        }

        if (wantsAdmin && !string.Equals(request.OfficerCode?.Trim(), _officerInviteCode, StringComparison.Ordinal))
        {
            return BadRequest(new { message = "A valid Officer Verification Code is required to register as a Welfare Officer." });
        }

        bool exists = await _context.Users.AnyAsync(u => u.Email.ToLower() == email);
        if (exists)
        {
            return Conflict(new { message = "This email is already registered. Please sign in." });
        }

        var user = new User
        {
            FullName = fullName,
            Email = email,
            PasswordHash = _passwordService.HashPassword(password),
            PhoneNumber = phone,
            Role = wantsAdmin ? "Admin" : "Family",
            CreatedAt = DateTime.UtcNow
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        string token = _tokenService.CreateToken(user);
        return Created(string.Empty, new AuthResponse(
            token,
            new UserSummaryDto(user.Id, user.FullName, user.Email, user.PhoneNumber, user.Role)
        ));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        string email = request.Email?.Trim().ToLowerInvariant() ?? string.Empty;
        string password = request.Password ?? string.Empty;

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return BadRequest(new { message = "Please enter both email and password." });
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == email);
        if (user is null)
        {
            return NotFound(new
            {
                code = "USER_NOT_FOUND",
                message = "No account found with this email. Please create an account first."
            });
        }

        if (!_passwordService.VerifyPassword(password, user.PasswordHash))
        {
            return Unauthorized(new
            {
                code = "INVALID_PASSWORD",
                message = "Incorrect password. Please try again."
            });
        }

        string token = _tokenService.CreateToken(user);
        return Ok(new AuthResponse(
            token,
            new UserSummaryDto(user.Id, user.FullName, user.Email, user.PhoneNumber, user.Role)
        ));
    }

    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        TokenUserClaims? claims = _tokenService.GetClaimsFromRequest(Request);
        if (claims is null)
        {
            return Unauthorized(new { message = "Missing or invalid authorization token." });
        }

        var user = await _context.Users.FindAsync(claims.UserId);
        if (user is null)
        {
            return Unauthorized(new { message = "User account not found." });
        }

        return Ok(new UserSummaryDto(user.Id, user.FullName, user.Email, user.PhoneNumber, user.Role));
    }
}
