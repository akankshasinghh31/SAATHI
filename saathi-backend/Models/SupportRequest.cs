namespace saathi_backend.Models;

/// <summary>
/// Represents a support or welfare assistance request submitted by a family user.
/// </summary>
public class SupportRequest
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public string RequestTitle { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string RequestCategory { get; set; } = string.Empty;

    public string Priority { get; set; } = "Normal";

    public string Status { get; set; } = "Pending";

    public string AdminNotes { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }
}
