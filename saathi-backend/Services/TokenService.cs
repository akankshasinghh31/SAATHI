using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using saathi_backend.Models;

namespace saathi_backend.Services;

/// <summary>
/// Issues and validates HMAC-SHA256 JWT tokens for authenticated SAATHI users.
/// </summary>
public class TokenService
{
    private readonly byte[] _signingKey;
    private readonly string _issuer;
    private readonly string _audience;

    public TokenService(IConfiguration configuration)
    {
        string rawKey = configuration["Jwt:Key"]
            ?? "SAATHI_Dev_Only_Signing_Key_Change_In_Production_2026!";
        _signingKey = Encoding.UTF8.GetBytes(rawKey);
        _issuer = configuration["Jwt:Issuer"] ?? "SAATHI.API";
        _audience = configuration["Jwt:Audience"] ?? "SAATHI.Client";
    }

    public string CreateToken(User user)
    {
        var header = new { alg = "HS256", typ = "JWT" };
        long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var payload = new
        {
            sub = user.Id.ToString(),
            email = user.Email,
            name = user.FullName,
            role = user.Role,
            iss = _issuer,
            aud = _audience,
            iat = now,
            exp = now + 86_400 // 24 hours
        };

        string headerEncoded = Base64UrlEncode(JsonSerializer.SerializeToUtf8Bytes(header));
        string payloadEncoded = Base64UrlEncode(JsonSerializer.SerializeToUtf8Bytes(payload));
        string signingInput = $"{headerEncoded}.{payloadEncoded}";
        string signature = Sign(signingInput);

        return $"{signingInput}.{signature}";
    }

    public TokenUserClaims? GetClaimsFromRequest(HttpRequest request)
    {
        string? authHeader = request.Headers.Authorization.FirstOrDefault();
        if (string.IsNullOrWhiteSpace(authHeader) ||
            !authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        string bearerToken = authHeader["Bearer ".Length..].Trim();
        return ValidateToken(bearerToken);
    }

    public TokenUserClaims? ValidateToken(string? token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return null;
        }

        string[] segments = token.Split('.');
        if (segments.Length != 3)
        {
            return null;
        }

        string signingInput = $"{segments[0]}.{segments[1]}";
        string expectedSig = Sign(signingInput);

        byte[] actualBytes = Encoding.UTF8.GetBytes(segments[2]);
        byte[] expectedBytes = Encoding.UTF8.GetBytes(expectedSig);
        if (!CryptographicOperations.FixedTimeEquals(actualBytes, expectedBytes))
        {
            return null;
        }

        try
        {
            byte[] payloadBytes = Base64UrlDecode(segments[1]);
            using JsonDocument doc = JsonDocument.Parse(payloadBytes);
            JsonElement root = doc.RootElement;

            if (!root.TryGetProperty("exp", out JsonElement expElement) ||
                expElement.GetInt64() < DateTimeOffset.UtcNow.ToUnixTimeSeconds())
            {
                return null;
            }

            if (!root.TryGetProperty("sub", out JsonElement subElement) ||
                !int.TryParse(subElement.GetString(), out int userId))
            {
                return null;
            }

            string email = root.TryGetProperty("email", out var e) ? e.GetString() ?? "" : "";
            string name = root.TryGetProperty("name", out var n) ? n.GetString() ?? "" : "";
            string role = root.TryGetProperty("role", out var r) ? r.GetString() ?? "Family" : "Family";

            return new TokenUserClaims(userId, email, name, role);
        }
        catch
        {
            return null;
        }
    }

    private string Sign(string input)
    {
        using var hmac = new HMACSHA256(_signingKey);
        byte[] hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(input));
        return Base64UrlEncode(hash);
    }

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[] Base64UrlDecode(string input)
    {
        string padded = input.Replace('-', '+').Replace('_', '/');
        switch (padded.Length % 4)
        {
            case 2: padded += "=="; break;
            case 3: padded += "="; break;
        }
        return Convert.FromBase64String(padded);
    }
}

public record TokenUserClaims(int UserId, string Email, string FullName, string Role);
