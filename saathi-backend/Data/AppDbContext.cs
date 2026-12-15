using Microsoft.EntityFrameworkCore;
using saathi_backend.Models;

namespace saathi_backend.Data;

/// <summary>
/// Entity Framework Core database context for the SAATHI application.
/// </summary>
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users { get; set; }

    public DbSet<WelfareScheme> WelfareSchemes { get; set; }

    public DbSet<SupportRequest> SupportRequests { get; set; }

    public DbSet<EmergencyContact> EmergencyContacts { get; set; }

    public DbSet<FamilyMember> FamilyMembers { get; set; }
}
