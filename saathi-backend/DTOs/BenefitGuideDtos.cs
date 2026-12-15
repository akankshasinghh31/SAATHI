using saathi_backend.Models;

namespace saathi_backend.DTOs;

public record BenefitQueryRequest(
    string Query,
    string Language = "en-IN"
);

public record MatchedSchemeDto(
    int Id,
    string SchemeName,
    string Category,
    string Description,
    string Eligibility,
    string ApplicationProcess,
    string OfficialWebsite,
    IReadOnlyList<string> RequiredDocumentsList,
    int MatchScore
);

public record BenefitQueryResponse(
    string Answer,
    string SuggestedRoute,
    string Disclaimer,
    IReadOnlyList<MatchedSchemeDto> MatchedSchemes
);

public record ReadinessCheckRequest(
    int SchemeId,
    IReadOnlyList<string> AvailableDocuments
);

public record ReadinessCheckResponse(
    int SchemeId,
    string SchemeName,
    int TotalRequired,
    int ReadyCount,
    int ReadinessPercentage,
    IReadOnlyList<string> MissingDocuments,
    string Summary
);
