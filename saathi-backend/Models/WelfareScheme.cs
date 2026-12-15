
namespace saathi_backend.Models;

public class WelfareScheme
{
    public int Id { get; set; }

    public string SchemeName { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string Eligibility { get; set; } = string.Empty;

    public string RequiredDocuments { get; set; } = string.Empty;

    public string ApplicationProcess { get; set; } = string.Empty;

    public string Category { get; set; } = string.Empty;

    public string OfficialWebsite { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
