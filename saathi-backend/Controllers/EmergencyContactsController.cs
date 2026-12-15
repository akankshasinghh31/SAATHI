
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using saathi_backend.Data;

namespace saathi_backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EmergencyContactsController : ControllerBase
{
    private readonly AppDbContext _context;

    public EmergencyContactsController(AppDbContext context)
    {
        _context = context;
    }

    // Get all emergency contacts
    [HttpGet]
    public async Task<IActionResult> GetContacts()
    {
        var contacts = await _context.EmergencyContacts
            .ToListAsync();

        return Ok(contacts);
    }

    // Get emergency contact by ID
    [HttpGet("{id}")]
    public async Task<IActionResult> GetContactById(int id)
    {
        var contact = await _context.EmergencyContacts
            .FirstOrDefaultAsync(c => c.Id == id);

        if (contact == null)
        {
            return NotFound(new
            {
                message = "Emergency contact not found."
            });
        }

        return Ok(contact);
    }
}
