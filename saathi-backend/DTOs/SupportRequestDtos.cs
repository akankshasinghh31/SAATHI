namespace saathi_backend.DTOs;

public record CreateSupportRequestDto(
    int UserId,
    string RequestTitle,
    string Description,
    string RequestCategory,
    string Priority = "Normal"
);

public record UpdateSupportStatusDto(
    string Status,
    string? AdminNotes = null
);
