namespace saathi_backend.DTOs;

public record RegisterRequest(
    string FullName,
    string Email,
    string Password,
    string? PhoneNumber = null,
    string Role = "Family",
    string? OfficerCode = null
);

public record LoginRequest(
    string Email,
    string Password
);

public record UserSummaryDto(
    int Id,
    string FullName,
    string Email,
    string PhoneNumber,
    string Role
);

public record AuthResponse(
    string Token,
    UserSummaryDto User
);
