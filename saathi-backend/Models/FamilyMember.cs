namespace saathi_backend.Models;

public class FamilyMember
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Relationship { get; set; } = string.Empty;

    public string PhoneNumber { get; set; } = string.Empty;

    public string EmergencyDetails { get; set; } = string.Empty;

    public bool ShareLocationEnabled { get; set; }

    public string LastSharedLocation { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
