using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using saathi_backend.Data;
using saathi_backend.DTOs;
using saathi_backend.Services;

namespace saathi_backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BenefitGuideController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly BenefitGuideService _guideService;

    public BenefitGuideController(AppDbContext context, BenefitGuideService guideService)
    {
        _context = context;
        _guideService = guideService;
    }

    [HttpPost("recommend")]
    public async Task<IActionResult> Recommend([FromBody] BenefitQueryRequest request)
    {
        var schemes = await _context.WelfareSchemes
            .OrderBy(s => s.Id)
            .ToListAsync();

        var response = _guideService.RecommendSchemes(
            request.Query,
            request.Language,
            schemes
        );

        return Ok(response);
    }

    [HttpPost("readiness")]
    public async Task<IActionResult> CheckReadiness([FromBody] ReadinessCheckRequest request)
    {
        var scheme = await _context.WelfareSchemes
            .FirstOrDefaultAsync(s => s.Id == request.SchemeId);

        if (scheme is null)
        {
            return NotFound(new { message = "Welfare scheme not found." });
        }

        var result = _guideService.CalculateReadiness(
            scheme,
            request.AvailableDocuments ?? []
        );

        return Ok(result);
    }
}
