using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using saathi_backend.Controllers;
using saathi_backend.Data;
using saathi_backend.DTOs;
using saathi_backend.Models;
using saathi_backend.Services;
using Xunit;

namespace saathi_backend.Tests;

public class SaathiControllersTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly AppDbContext _db;
    private readonly TokenService _tokenService;
    private readonly LocationProtectionService _locationProtection;

    public SaathiControllersTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        _db = new AppDbContext(options);
        DbSeeder.Seed(_db, new PasswordService());

        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "Test_Signing_Key_For_SAATHI_Unit_Tests_2026!",
                ["Jwt:Issuer"] = "SAATHI.Tests",
                ["Jwt:Audience"] = "SAATHI.Tests"
            })
            .Build();

        _tokenService = new TokenService(config);
        _locationProtection = new LocationProtectionService(new EphemeralDataProtectionProvider());
    }

    private void AttachJwtUser(ControllerBase controller, User user)
    {
        string token = _tokenService.CreateToken(user);
        var httpContext = new DefaultHttpContext();
        httpContext.Request.Headers.Authorization = $"Bearer {token}";
        controller.ControllerContext = new ControllerContext { HttpContext = httpContext };
    }

    [Fact]
    public void Seeder_PopulatesDemoUsersSchemesAndEmergencyContacts()
    {
        Assert.True(_db.Users.Any(u => u.Email == "demo@saathi.in" && u.Role == "Family"));
        Assert.True(_db.Users.Any(u => u.Email == "admin@saathi.in" && u.Role == "Admin"));
        Assert.True(_db.WelfareSchemes.Count() >= 6);
        Assert.True(_db.EmergencyContacts.Count() >= 7);
    }

    [Fact]
    public async Task SupportRequestsController_EnforcesAuthAndUpdatesStatus()
    {
        var familyUser = _db.Users.First(u => u.Email == "demo@saathi.in");
        var adminUser = _db.Users.First(u => u.Email == "admin@saathi.in");
        var controller = new SupportRequestsController(_db, _tokenService);

        // Unauthenticated requests are rejected
        controller.ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() };
        Assert.IsType<UnauthorizedObjectResult>(await controller.GetRequests());

        // Family user creates request
        AttachJwtUser(controller, familyUser);
        var createResult = await controller.CreateRequest(
            new CreateSupportRequestDto(familyUser.Id, "Scholarship Guidance", "Need PMSS help", "Education Support", "High")
        );
        var created = Assert.IsType<CreatedAtActionResult>(createResult);
        var saved = Assert.IsType<SupportRequest>(created.Value);
        Assert.Equal("Pending", saved.Status);

        // Family user cannot change status
        Assert.IsType<ForbidResult>(
            await controller.UpdateStatus(saved.Id, new UpdateSupportStatusDto("Resolved", "Nope"))
        );

        // Second family user cannot see or delete first user's request
        var secondUser = new User
        {
            FullName = "Second Family User",
            Email = "second@gmail.com",
            PasswordHash = "hash",
            Role = "Family"
        };
        _db.Users.Add(secondUser);
        await _db.SaveChangesAsync();

        AttachJwtUser(controller, secondUser);
        var secondUserView = Assert.IsType<OkObjectResult>(await controller.GetRequests());
        var secondUserList = Assert.IsAssignableFrom<IEnumerable<SupportRequest>>(secondUserView.Value);
        Assert.Empty(secondUserList);
        Assert.IsType<ForbidResult>(await controller.DeleteRequest(saved.Id));

        // Admin updates status
        AttachJwtUser(controller, adminUser);
        var updateResult = await controller.UpdateStatus(
            saved.Id,
            new UpdateSupportStatusDto("In Progress", "Assigned to welfare officer")
        );
        var okUpdate = Assert.IsType<OkObjectResult>(updateResult);
        var updated = Assert.IsType<SupportRequest>(okUpdate.Value);
        Assert.Equal("In Progress", updated.Status);
        Assert.Equal("Assigned to welfare officer", updated.AdminNotes);
        Assert.NotNull(updated.UpdatedAt);
    }

    [Fact]
    public void BenefitGuideService_MatchesSchemesAndCalculatesReadinessScore()
    {
        var service = new BenefitGuideService();
        var schemes = _db.WelfareSchemes.ToList();

        var recommendation = service.RecommendSchemes("education scholarship for college", "en-IN", schemes);
        Assert.NotEmpty(recommendation.MatchedSchemes);
        Assert.Contains(recommendation.MatchedSchemes, s => s.Category == "Education");

        var educationScheme = schemes.First(s => s.Category == "Education");
        var docs = BenefitGuideService.ParseDocuments(educationScheme.RequiredDocuments);
        var readiness = service.CalculateReadiness(educationScheme, docs.Take(docs.Count - 1).ToList());

        Assert.Equal(docs.Count, readiness.TotalRequired);
        Assert.Equal(docs.Count - 1, readiness.ReadyCount);
        Assert.Single(readiness.MissingDocuments);
    }

    [Fact]
    public async Task FamilyMembersController_EncryptsLocationAndBlocksUnauthorizedAccess()
    {
        var owner = _db.Users.First(u => u.Email == "demo@saathi.in");
        var otherUser = _db.Users.First(u => u.Email == "admin@saathi.in");
        var controller = new FamilyMembersController(_db, _tokenService, _locationProtection);

        // Unauthenticated call returns 401
        controller.ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() };
        Assert.IsType<UnauthorizedObjectResult>(await controller.GetFamilyMembers());

        // Owner saves contact with live location
        AttachJwtUser(controller, owner);

        // Reject invalid non-10-digit phone numbers
        var invalidPhoneResult = await controller.AddFamilyMember(new FamilyMember
        {
            FullName = "Short Number",
            Relationship = "Spouse",
            PhoneNumber = "12345"
        });
        Assert.IsType<BadRequestObjectResult>(invalidPhoneResult);

        var addResult = await controller.AddFamilyMember(new FamilyMember
        {
            FullName = "Sunita Devi",
            Relationship = "Spouse",
            PhoneNumber = "9876543210",
            ShareLocationEnabled = true,
            LastSharedLocation = "https://www.google.com/maps?q=28.613900,77.209000"
        });

        var okAdd = Assert.IsType<OkObjectResult>(addResult);
        var savedDto = Assert.IsType<FamilyMember>(okAdd.Value);
        Assert.True(savedDto.ShareLocationEnabled);
        Assert.Contains("google.com/maps", savedDto.LastSharedLocation);

        // Verify stored DB row is encrypted at rest
        var storedInDb = await _db.FamilyMembers.AsNoTracking().FirstAsync(m => m.Id == savedDto.Id);
        Assert.StartsWith("enc:", storedInDb.LastSharedLocation);
        Assert.DoesNotContain("google.com/maps", storedInDb.LastSharedLocation);

        // Other user cannot stop or view owner's contact
        AttachJwtUser(controller, otherUser);
        Assert.IsType<ForbidResult>(
            await controller.UpdateLocationSharing(savedDto.Id, new UpdateFamilyLocationDto(false, ""))
        );
        Assert.IsType<ForbidResult>(await controller.DeleteFamilyMember(savedDto.Id));

        // Owner stops sharing location and DB clears location
        AttachJwtUser(controller, owner);
        var stopResult = await controller.UpdateLocationSharing(
            savedDto.Id,
            new UpdateFamilyLocationDto(false, "")
        );
        var okStop = Assert.IsType<OkObjectResult>(stopResult);
        var stopped = Assert.IsType<FamilyMember>(okStop.Value);
        Assert.False(stopped.ShareLocationEnabled);
        Assert.Equal(string.Empty, stopped.LastSharedLocation);
    }

    public void Dispose()
    {
        _db.Dispose();
        _connection.Dispose();
    }
}
