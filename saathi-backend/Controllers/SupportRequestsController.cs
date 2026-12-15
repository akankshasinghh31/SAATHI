using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using saathi_backend.Data;
using saathi_backend.DTOs;
using saathi_backend.Models;
using saathi_backend.Services;

namespace saathi_backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SupportRequestsController : ControllerBase
{
    private static readonly HashSet<string> AllowedStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "Pending",
        "In Progress",
        "Resolved",
        "Rejected"
    };

    private static readonly HashSet<string> AllowedPriorities = new(StringComparer.OrdinalIgnoreCase)
    {
        "Normal",
        "High",
        "Urgent"
    };

    private readonly AppDbContext _context;
    private readonly TokenService _tokenService;

    public SupportRequestsController(AppDbContext context, TokenService tokenService)
    {
        _context = context;
        _tokenService = tokenService;
    }

    /// <summary>
    /// Returns support requests scoped to the authenticated user (or all requests for Admins).
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetRequests([FromQuery] int? userId = null, [FromQuery] string? status = null)
    {
        var claims = _tokenService.GetClaimsFromRequest(Request);
        if (claims is null)
        {
            return Unauthorized(new { message = "Please sign in to view support requests." });
        }

        IQueryable<SupportRequest> query = _context.SupportRequests.AsQueryable();

        bool isAdmin = string.Equals(claims.Role, "Admin", StringComparison.OrdinalIgnoreCase);
        if (!isAdmin)
        {
            query = query.Where(r => r.UserId == claims.UserId);
        }
        else if (userId.HasValue && userId.Value > 0)
        {
            query = query.Where(r => r.UserId == userId.Value);
        }

        if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "All", StringComparison.OrdinalIgnoreCase))
        {
            string normalizedStatus = status.Trim();
            query = query.Where(r => r.Status.ToLower() == normalizedStatus.ToLower());
        }

        var requests = await query
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return Ok(requests);
    }

    /// <summary>
    /// Creates a new support request owned by the authenticated user.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> CreateRequest([FromBody] CreateSupportRequestDto dto)
    {
        var claims = _tokenService.GetClaimsFromRequest(Request);
        if (claims is null)
        {
            return Unauthorized(new { message = "Please sign in before submitting a support request." });
        }

        if (string.IsNullOrWhiteSpace(dto.RequestTitle) ||
            string.IsNullOrWhiteSpace(dto.Description) ||
            string.IsNullOrWhiteSpace(dto.RequestCategory))
        {
            return BadRequest(new { message = "Please provide title, category, and description." });
        }

        string priority = AllowedPriorities.Contains(dto.Priority?.Trim() ?? string.Empty)
            ? dto.Priority!.Trim()
            : "Normal";

        var entity = new SupportRequest
        {
            UserId = claims.UserId,
            RequestTitle = dto.RequestTitle.Trim(),
            Description = dto.Description.Trim(),
            RequestCategory = dto.RequestCategory.Trim(),
            Priority = priority,
            Status = "Pending",
            AdminNotes = string.Empty,
            CreatedAt = DateTime.UtcNow
        };

        _context.SupportRequests.Add(entity);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetRequests), new { id = entity.Id }, entity);
    }

    /// <summary>
    /// Updates the review status and officer notes (Admin role only).
    /// </summary>
    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateSupportStatusDto dto)
    {
        var claims = _tokenService.GetClaimsFromRequest(Request);
        if (claims is null)
        {
            return Unauthorized(new { message = "Please sign in first." });
        }

        if (!string.Equals(claims.Role, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            return Forbid();
        }

        if (string.IsNullOrWhiteSpace(dto.Status) || !AllowedStatuses.Contains(dto.Status.Trim()))
        {
            return BadRequest(new
            {
                message = "Status must be one of: Pending, In Progress, Resolved, Rejected."
            });
        }

        var existing = await _context.SupportRequests.FindAsync(id);
        if (existing is null)
        {
            return NotFound(new { message = "Support request not found." });
        }

        existing.Status = AllowedStatuses.First(s => s.Equals(dto.Status.Trim(), StringComparison.OrdinalIgnoreCase));
        existing.AdminNotes = dto.AdminNotes?.Trim() ?? existing.AdminNotes;
        existing.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Ok(existing);
    }

    /// <summary>
    /// Deletes a support request owned by the caller (or by an Admin).
    /// </summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteRequest(int id)
    {
        var claims = _tokenService.GetClaimsFromRequest(Request);
        if (claims is null)
        {
            return Unauthorized(new { message = "Please sign in first." });
        }

        var existing = await _context.SupportRequests.FindAsync(id);
        if (existing is null)
        {
            return NotFound(new { message = "Support request not found." });
        }

        bool isAdmin = string.Equals(claims.Role, "Admin", StringComparison.OrdinalIgnoreCase);
        if (!isAdmin && existing.UserId != claims.UserId)
        {
            return Forbid();
        }

        _context.SupportRequests.Remove(existing);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
