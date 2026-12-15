using Microsoft.EntityFrameworkCore;
using saathi_backend.Data;
using saathi_backend.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddDataProtection();

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

builder.Services.AddSingleton<PasswordService>();
builder.Services.AddSingleton<TokenService>();
builder.Services.AddSingleton<LocationProtectionService>();
builder.Services.AddScoped<BenefitGuideService>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
    {
        policy.WithOrigins("http://localhost:4200", "http://127.0.0.1:4200")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("AllowAngular");

bool hasSpaBundle = !string.IsNullOrEmpty(app.Environment.WebRootPath) &&
    File.Exists(Path.Combine(app.Environment.WebRootPath, "index.html"));

if (hasSpaBundle)
{
    app.UseDefaultFiles();
    app.UseStaticFiles();
}

app.MapControllers();

// Migrate and seed initial data cleanly on startup
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var passwordService = scope.ServiceProvider.GetRequiredService<PasswordService>();
    DbSeeder.Seed(db, passwordService);
}

app.MapGet("/api/test", () => Results.Ok(new
{
    message = "SAATHI Backend is working!",
    status = "healthy"
}));

app.MapGet("/api/health", async (AppDbContext db) =>
{
    bool canConnect = await db.Database.CanConnectAsync();
    return Results.Ok(new
    {
        status = canConnect ? "healthy" : "degraded",
        database = canConnect ? "connected" : "disconnected",
        timestampUtc = DateTime.UtcNow
    });
});

if (hasSpaBundle)
{
    app.MapFallbackToFile("index.html");
}

app.Run();
