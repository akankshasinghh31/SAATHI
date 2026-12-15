using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using saathi_backend.Data;
using saathi_backend.Models;
using saathi_backend.Services;

namespace saathi_backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FamilyMembersController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TokenService _tokenService;
    private readonly LocationProtectionService _locationProtection;

    public FamilyMembersController(
        AppDbContext context,
        TokenService tokenService,
        LocationProtectionService locationProtection)
    {
        _context = context;
        _tokenService = tokenService;
        _locationProtection = locationProtection;
    }

    [HttpGet]
    public async Task<IActionResult> GetFamilyMembers()
    {
        var claims = _tokenService.GetClaimsFromRequest(Request);
        if (claims is null)
        {
            return Unauthorized(new { message = "Please sign in to view your trusted contacts." });
        }

        var members = await _context.FamilyMembers
            .Where(m => m.UserId == claims.UserId)
            .OrderByDescending(m => m.CreatedAt)
            .ToListAsync();

        return Ok(members.Select(ToClientDto));
    }

    [HttpPost]
    public async Task<IActionResult> AddFamilyMember([FromBody] FamilyMember member)
    {
        var claims = _tokenService.GetClaimsFromRequest(Request);
        if (claims is null)
        {
            return Unauthorized(new { message = "Please sign in to save trusted contacts." });
        }

        if (string.IsNullOrWhiteSpace(member.FullName) ||
            string.IsNullOrWhiteSpace(member.Relationship) ||
            string.IsNullOrWhiteSpace(member.PhoneNumber))
        {
            return BadRequest(new { message = "Please provide full name, relationship, and phone number." });
        }

        string cleanPhone = member.PhoneNumber.Trim();
        if (!Regex.IsMatch(cleanPhone, @"^\d{10}$"))
        {
            return BadRequest(new { message = "Phone number must be exactly 10 digits." });
        }

        string plainLocation = member.ShareLocationEnabled
            ? (member.LastSharedLocation?.Trim() ?? string.Empty)
            : string.Empty;

        var entity = new FamilyMember
        {
            UserId = claims.UserId,
            FullName = member.FullName.Trim(),
            Relationship = member.Relationship.Trim(),
            PhoneNumber = cleanPhone,
            EmergencyDetails = member.EmergencyDetails?.Trim() ?? string.Empty,
            ShareLocationEnabled = member.ShareLocationEnabled,
            LastSharedLocation = _locationProtection.Protect(plainLocation),
            CreatedAt = DateTime.UtcNow
        };

        _context.FamilyMembers.Add(entity);
        await _context.SaveChangesAsync();

        return Ok(ToClientDto(entity));
    }

    [HttpPut("{id}/location")]
    public async Task<IActionResult> UpdateLocationSharing(int id, [FromBody] UpdateFamilyLocationDto dto)
    {
        var claims = _tokenService.GetClaimsFromRequest(Request);
        if (claims is null)
        {
            return Unauthorized(new { message = "Please sign in to update location settings." });
        }

        var member = await _context.FamilyMembers.FindAsync(id);
        if (member is null)
        {
            return NotFound(new { message = "Family member not found." });
        }

        if (member.UserId != claims.UserId)
        {
            return Forbid();
        }

        member.ShareLocationEnabled = dto.ShareLocationEnabled;

        if (!dto.ShareLocationEnabled)
        {
            member.LastSharedLocation = string.Empty;
        }
        else if (dto.LastSharedLocation is not null)
        {
            member.LastSharedLocation = _locationProtection.Protect(dto.LastSharedLocation);
        }

        await _context.SaveChangesAsync();
        return Ok(ToClientDto(member));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteFamilyMember(int id)
    {
        var claims = _tokenService.GetClaimsFromRequest(Request);
        if (claims is null)
        {
            return Unauthorized(new { message = "Please sign in to remove trusted contacts." });
        }

        var member = await _context.FamilyMembers.FindAsync(id);
        if (member is null)
        {
            return NotFound(new { message = "Family member not found." });
        }

        if (member.UserId != claims.UserId)
        {
            return Forbid();
        }

        _context.FamilyMembers.Remove(member);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    private FamilyMember ToClientDto(FamilyMember entity) =>
        new()
        {
            Id = entity.Id,
            UserId = entity.UserId,
            FullName = entity.FullName,
            Relationship = entity.Relationship,
            PhoneNumber = entity.PhoneNumber,
            EmergencyDetails = entity.EmergencyDetails,
            ShareLocationEnabled = entity.ShareLocationEnabled,
            LastSharedLocation = entity.ShareLocationEnabled
                ? _locationProtection.Unprotect(entity.LastSharedLocation)
                : string.Empty,
            CreatedAt = entity.CreatedAt
        };
}

public record UpdateFamilyLocationDto(bool ShareLocationEnabled, string? LastSharedLocation = null);
