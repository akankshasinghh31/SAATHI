using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using saathi_backend.Controllers;
using saathi_backend.Data;
using saathi_backend.DTOs;
using saathi_backend.Services;
using Xunit;

namespace saathi_backend.Tests;

public class AuthAndSecurityTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly AppDbContext _db;
    private readonly PasswordService _passwordService;
    private readonly TokenService _tokenService;
    private readonly IConfiguration _config;

    public AuthAndSecurityTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        _db = new AppDbContext(options);
        _db.Database.Migrate();

        _passwordService = new PasswordService();
        _config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "Test_Signing_Key_For_SAATHI_Unit_Tests_2026!",
                ["Jwt:Issuer"] = "SAATHI.Tests",
                ["Jwt:Audience"] = "SAATHI.Tests",
                ["OfficerInviteCode"] = "TEST-OFFICER-CODE"
            })
            .Build();
        _tokenService = new TokenService(_config);
    }

    [Fact]
    public void PasswordService_HashesAndVerifiesCorrectly()
    {
        string hash = _passwordService.HashPassword("Saathi@123");

        Assert.NotEqual("Saathi@123", hash);
        Assert.True(_passwordService.VerifyPassword("Saathi@123", hash));
        Assert.False(_passwordService.VerifyPassword("WrongPass", hash));
    }

    [Fact]
    public async Task AuthController_RegisterAndLogin_EnforcesOfficerCodeAndValidatesJwt()
    {
        var controller = new AuthController(_db, _passwordService, _tokenService, _config);

        // Unauthorized Admin signup without valid officer code is rejected
        var unauthorizedAdmin = await controller.Register(
            new RegisterRequest("Rogue User", "rogue@gmail.com", "StrongPass@1", null, "Admin", "WRONG")
        );
        Assert.IsType<BadRequestObjectResult>(unauthorizedAdmin);

        // Valid Admin signup with officer code succeeds
        var validAdmin = await controller.Register(
            new RegisterRequest("Officer Rao", "officer.rao@gmail.com", "StrongPass@1", null, "Admin", "TEST-OFFICER-CODE")
        );
        var createdAdmin = Assert.IsType<CreatedResult>(validAdmin);
        var adminPayload = Assert.IsType<AuthResponse>(createdAdmin.Value);
        Assert.Equal("Admin", adminPayload.User.Role);

        // Standard Family signup
        var registerResult = await controller.Register(
            new RegisterRequest("Ananya Sharma", "ananya@example.com", "StrongPass@1", "9876543210")
        );

        var created = Assert.IsType<CreatedResult>(registerResult);
        var authPayload = Assert.IsType<AuthResponse>(created.Value);
        Assert.Equal("Family", authPayload.User.Role);
        Assert.NotNull(_tokenService.ValidateToken(authPayload.Token));

        var duplicateResult = await controller.Register(
            new RegisterRequest("Ananya Duplicate", "ananya@example.com", "StrongPass@1")
        );
        Assert.IsType<ConflictObjectResult>(duplicateResult);

        var loginResult = await controller.Login(new LoginRequest("ananya@example.com", "StrongPass@1"));
        Assert.IsType<OkObjectResult>(loginResult);

        var badPassword = await controller.Login(new LoginRequest("ananya@example.com", "WrongPass"));
        Assert.IsType<UnauthorizedObjectResult>(badPassword);

        var unknownUser = await controller.Login(new LoginRequest("newuser@gmail.com", "StrongPass@1"));
        Assert.IsType<NotFoundObjectResult>(unknownUser);
    }

    public void Dispose()
    {
        _db.Dispose();
        _connection.Dispose();
    }
}
