
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using saathi_backend.Data;

namespace saathi_backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WelfareSchemesController : ControllerBase
{
    private readonly AppDbContext _context;

    public WelfareSchemesController(AppDbContext context)
    {
        _context = context;
    }

    // Get all welfare schemes
    [HttpGet]
    public async Task<IActionResult> GetSchemes()
    {
        var schemes = await _context.WelfareSchemes.ToListAsync();

        return Ok(schemes);
    }

    // Get scheme by ID
    [HttpGet("{id}")]
    public async Task<IActionResult> GetSchemeById(int id)
    {
        var scheme = await _context.WelfareSchemes
            .FirstOrDefaultAsync(s => s.Id == id);

        if (scheme == null)
        {
            return NotFound(new
            {
                message = "Welfare scheme not found."
            });
        }

        return Ok(scheme);
    }
}
