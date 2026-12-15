
namespace saathi_backend.Models;

public class EmergencyContact
{
    public int Id { get; set; }

    public string ContactName { get; set; } = string.Empty;

    public string ContactNumber { get; set; } = string.Empty;

    public string ContactType { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string AvailableHours { get; set; } = string.Empty;
}
