using Microsoft.AspNetCore.DataProtection;

namespace saathi_backend.Services;

/// <summary>
/// Encrypts and decrypts saved family location links at rest using ASP.NET Core Data Protection.
/// </summary>
public class LocationProtectionService
{
    private const string ProtectedPrefix = "enc:";
    private readonly IDataProtector _protector;

    public LocationProtectionService(IDataProtectionProvider provider)
    {
        _protector = provider.CreateProtector("SAATHI.FamilyLocation.v1");
    }

    public string Protect(string? plainLocation)
    {
        if (string.IsNullOrWhiteSpace(plainLocation))
        {
            return string.Empty;
        }

        string trimmed = plainLocation.Trim();
        if (trimmed.StartsWith(ProtectedPrefix, StringComparison.Ordinal))
        {
            return trimmed;
        }

        return ProtectedPrefix + _protector.Protect(trimmed);
    }

    public string Unprotect(string? storedLocation)
    {
        if (string.IsNullOrWhiteSpace(storedLocation))
        {
            return string.Empty;
        }

        if (!storedLocation.StartsWith(ProtectedPrefix, StringComparison.Ordinal))
        {
            return storedLocation;
        }

        try
        {
            return _protector.Unprotect(storedLocation[ProtectedPrefix.Length..]);
        }
        catch
        {
            return string.Empty;
        }
    }
}
