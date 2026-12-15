using saathi_backend.DTOs;
using saathi_backend.Models;

namespace saathi_backend.Services;

/// <summary>
/// Matches user queries against verified database welfare schemes and computes deterministic document readiness scores.
/// </summary>
public class BenefitGuideService
{
    private static readonly Dictionary<string, string[]> IntentKeywords = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Education"] = ["education", "scholarship", "pmss", "school", "college", "study", "tuition", "padhai", "shiksha", "शिक्षा", "छात्रवृत्ति", "पढ़ाई", "स्कूल", "कॉलेज"],
        ["Healthcare"] = ["medical", "hospital", "doctor", "health", "echs", "treatment", "medicine", "ilaj", "चिकित्सा", "अस्पताल", "इलाज", "दवाई", "स्वास्थ्य"],
        ["Family Support"] = ["family", "welfare", "financial", "grant", "marriage", "ksb", "parivar", "kalyan", "परिवार", "कल्याण", "सहायता", "मदद", "वेलफेयर", "स्कीम", "योजना"],
        ["Housing"] = ["housing", "quarter", "relocation", "posting", "transfer", "accommodation", "awaas", "घर", "आवास", "स्थानांतरण"],
        ["Pension"] = ["pension", "sparsh", "widow", "veerangana", "ex-servicemen", "retired", "पेंशन", "वीरांगना", "पूर्व सैनिक"],
        ["Skill & Career"] = ["skill", "career", "job", "training", "employment", "resettlement", "dgr", "रोजगार", "नौकरी", "प्रशिक्षण"]
    };

    public BenefitQueryResponse RecommendSchemes(string query, string language, IReadOnlyList<WelfareScheme> schemes)
    {
        bool isHindi = string.Equals(language, "hi-IN", StringComparison.OrdinalIgnoreCase);
        string normalizedQuery = (query ?? string.Empty).Trim();
        string lower = normalizedQuery.ToLowerInvariant();

        string suggestedRoute = DetectRoute(lower);
        string disclaimer = isHindi
            ? "नोट: फॉर्म भरने से पहले सरकारी वेबसाइट पर नियम जरूर देख लें।"
            : "Note: Please check the official website before filling out any form.";

        if (string.IsNullOrWhiteSpace(normalizedQuery))
        {
            return new BenefitQueryResponse(
                isHindi
                    ? "बोलकर या लिखकर पूछें — जैसे बच्चों की पढ़ाई, अस्पताल, घर, पेंशन या इमरजेंसी नंबर।"
                    : "Type or speak what help you need — like school fees, hospital care, house, pension, or emergency numbers.",
                "/welfare",
                disclaimer,
                schemes.Take(3).Select(s => ToMatchedDto(s, 50)).ToList()
            );
        }

        var scored = schemes
            .Select(scheme => new { Scheme = scheme, Score = ScoreScheme(scheme, lower) })
            .Where(x => x.Score > 0)
            .OrderByDescending(x => x.Score)
            .ThenBy(x => x.Scheme.Id)
            .Take(3)
            .ToList();

        if (scored.Count == 0 && (suggestedRoute == "/emergency" || suggestedRoute == "/request-tracking"))
        {
            string directMsg = suggestedRoute == "/emergency"
                ? (isHindi
                    ? "किसी भी इमरजेंसी में तुरंत 112 पर कॉल करें। एम्बुलेंस के लिए 108 और आग के लिए 101 पर कॉल कर सकते हैं।"
                    : "In an emergency, call 112 right away. Call 108 for an ambulance or 101 for fire help.")
                : (isHindi
                    ? "आप Request Tracking पेज पर अपनी मदद की रिक्वेस्ट भेज सकते हैं और उसका स्टेटस देख सकते हैं।"
                    : "Go to the Request Tracking page to send a help request and check its status.");

            return new BenefitQueryResponse(directMsg, suggestedRoute, disclaimer, []);
        }

        if (scored.Count == 0)
        {
            scored = schemes.Take(3).Select(s => new { Scheme = s, Score = 40 }).ToList();
        }

        List<MatchedSchemeDto> matched = scored.Select(x => ToMatchedDto(x.Scheme, Math.Min(100, x.Score))).ToList();
        string schemeNames = string.Join(", ", matched.Select(m => m.SchemeName));

        string answer = isHindi
            ? $"आपकी मदद के लिए ये योजनाएं हैं: {schemeNames}। नीचे हर योजना के बारे में आसान शब्दों में लिखा है।"
            : $"Here is what can help you: {schemeNames}. Look below to see who can apply and what papers you need.";

        return new BenefitQueryResponse(answer, suggestedRoute, disclaimer, matched);
    }

    public ReadinessCheckResponse CalculateReadiness(WelfareScheme scheme, IReadOnlyList<string> availableDocuments)
    {
        IReadOnlyList<string> requiredDocs = ParseDocuments(scheme.RequiredDocuments);
        if (requiredDocs.Count == 0)
        {
            return new ReadinessCheckResponse(
                scheme.Id,
                scheme.SchemeName,
                0,
                0,
                100,
                [],
                "Refer to official scheme guidelines for specific documents."
            );
        }

        var availableSet = new HashSet<string>(
            availableDocuments.Select(d => d.Trim()),
            StringComparer.OrdinalIgnoreCase
        );

        var missing = requiredDocs.Where(doc => !availableSet.Contains(doc)).ToList();
        int readyCount = requiredDocs.Count - missing.Count;
        int percentage = (int)Math.Round(readyCount * 100.0 / requiredDocs.Count);

        string summary = missing.Count == 0
            ? $"All {requiredDocs.Count} listed documents are ready. Verify details on the official portal before submitting."
            : $"{readyCount} of {requiredDocs.Count} documents ready ({percentage}%). Missing: {string.Join(", ", missing)}.";

        return new ReadinessCheckResponse(
            scheme.Id,
            scheme.SchemeName,
            requiredDocs.Count,
            readyCount,
            percentage,
            missing,
            summary
        );
    }

    public static IReadOnlyList<string> ParseDocuments(string rawDocuments)
    {
        if (string.IsNullOrWhiteSpace(rawDocuments))
        {
            return [];
        }

        return rawDocuments
            .Split(['|', ';', ','], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(d => !string.IsNullOrWhiteSpace(d))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static MatchedSchemeDto ToMatchedDto(WelfareScheme scheme, int score) =>
        new(
            scheme.Id,
            scheme.SchemeName,
            scheme.Category,
            scheme.Description,
            scheme.Eligibility,
            scheme.ApplicationProcess,
            scheme.OfficialWebsite,
            ParseDocuments(scheme.RequiredDocuments),
            score
        );

    private static string DetectRoute(string lower)
    {
        if (lower.Contains("emergency") || lower.Contains("ambulance") || lower.Contains("112") ||
            lower.Contains("108") || lower.Contains("fire") || lower.Contains("आपात") || lower.Contains("इमरजेंसी"))
        {
            return "/emergency";
        }

        if (lower.Contains("scholarship") || lower.Contains("pmss") || lower.Contains("college") || lower.Contains("छात्रवृत्ति"))
        {
            return "/education";
        }

        if (lower.Contains("request") || lower.Contains("track") || lower.Contains("status") || lower.Contains("अनुरोध"))
        {
            return "/request-tracking";
        }

        return "/welfare";
    }

    private static int ScoreScheme(WelfareScheme scheme, string lowerQuery)
    {
        int score = 0;

        if (IntentKeywords.TryGetValue(scheme.Category, out string[]? categoryTerms))
        {
            foreach (string term in categoryTerms)
            {
                if (lowerQuery.Contains(term, StringComparison.OrdinalIgnoreCase))
                {
                    score += 35;
                }
            }
        }

        string[] queryTokens = lowerQuery
            .Split([' ', ',', '.', '?', '!'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(t => t.Length >= 3)
            .ToArray();

        string searchable = $"{scheme.SchemeName} {scheme.Category} {scheme.Description} {scheme.Eligibility}".ToLowerInvariant();
        foreach (string token in queryTokens)
        {
            if (searchable.Contains(token, StringComparison.OrdinalIgnoreCase))
            {
                score += 20;
            }
        }

        return score;
    }
}
