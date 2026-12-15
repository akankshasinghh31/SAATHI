using Microsoft.EntityFrameworkCore;
using saathi_backend.Models;
using saathi_backend.Services;

namespace saathi_backend.Data;

/// <summary>
/// Idempotently seeds demo users, ultra-simple English welfare schemes, and emergency helplines.
/// </summary>
public static class DbSeeder
{
    public static void Seed(AppDbContext db, PasswordService passwordService)
    {
        db.Database.Migrate();

        SeedUsers(db, passwordService);
        SeedWelfareSchemes(db);
        SeedEmergencyContacts(db);
    }

    private static void SeedUsers(AppDbContext db, PasswordService passwordService)
    {
        var demoUser = db.Users.FirstOrDefault(u => u.Email == "demo@saathi.in");
        if (demoUser is null)
        {
            db.Users.Add(new User
            {
                FullName = "Demo User",
                Email = "demo@saathi.in",
                PasswordHash = passwordService.HashPassword("Saathi@123"),
                PhoneNumber = "9876543210",
                Role = "Family",
                CreatedAt = DateTime.UtcNow
            });
        }
        else if (demoUser.FullName == "Demo Family Member")
        {
            demoUser.FullName = "Demo User";
        }

        var adminUser = db.Users.FirstOrDefault(u => u.Email == "admin@saathi.in");
        if (adminUser is null)
        {
            db.Users.Add(new User
            {
                FullName = "Welfare Officer",
                Email = "admin@saathi.in",
                PasswordHash = passwordService.HashPassword("Admin@123"),
                PhoneNumber = "9876500000",
                Role = "Admin",
                CreatedAt = DateTime.UtcNow
            });
        }
        else if (adminUser.FullName.Contains("(Admin)", StringComparison.OrdinalIgnoreCase))
        {
            adminUser.FullName = "Welfare Officer";
        }

        db.SaveChanges();
    }

    private static void SeedWelfareSchemes(AppDbContext db)
    {
        var desiredSchemes = new List<WelfareScheme>
        {
            new()
            {
                SchemeName = "Education Assistance",
                Category = "Education",
                Description = "School and college fee help for soldiers' children.",
                Eligibility = "Children and wives of serving or retired soldiers.",
                RequiredDocuments = "Army ID Card | School or College Marksheet | Fee Receipt | Bank Passbook",
                ApplicationProcess = "Check the website, keep your papers ready, and fill the form online.",
                OfficialWebsite = "https://www.desw.gov.in/prime-ministers-scholarship-scheme-pmss"
            },
            new()
            {
                SchemeName = "Medical Assistance",
                Category = "Healthcare",
                Description = "Free or low-cost doctor checkups, medicines, and hospital care.",
                Eligibility = "Serving soldiers, retired soldiers, and their families with an ECHS card.",
                RequiredDocuments = "ECHS Card | Doctor Slip | Aadhaar or ID Card | Bank Passbook",
                ApplicationProcess = "Go to your nearest ECHS clinic or Sainik office with your card.",
                OfficialWebsite = "https://echs.gov.in/"
            },
            new()
            {
                SchemeName = "Family Welfare Support",
                Category = "Family Support",
                Description = "Monthly money help and daughter marriage support for families.",
                Eligibility = "Families and widows of serving or retired soldiers.",
                RequiredDocuments = "ID Card | Discharge Book | Income Paper | Bank Passbook",
                ApplicationProcess = "Sign in on the KSB website, upload papers, and check status at your local office.",
                OfficialWebsite = "https://ksb.gov.in/"
            },
            new()
            {
                SchemeName = "Housing & Posting Support",
                Category = "Housing",
                Description = "Help with family house and shifting when a soldier changes posting.",
                Eligibility = "Serving soldiers, retired soldiers, and widows needing a house.",
                RequiredDocuments = "Posting Order | Army ID Card | Family Details | Bank Passbook",
                ApplicationProcess = "Ask your local station office or check the army website.",
                OfficialWebsite = "https://www.indianarmy.nic.in/"
            },
            new()
            {
                SchemeName = "Pension & Widow Support",
                Category = "Pension",
                Description = "Easy way to check pension money and solve pension problems.",
                Eligibility = "Retired soldiers and widows who get pension on SPARSH.",
                RequiredDocuments = "Pension Paper (PPO) | Discharge Book | Aadhaar Card | Bank Passbook",
                ApplicationProcess = "Log in on the SPARSH website or visit your nearest CSC centre.",
                OfficialWebsite = "https://sparsh.defencepension.gov.in/"
            },
            new()
            {
                SchemeName = "Job & Skill Training",
                Category = "Skill & Career",
                Description = "Free job training courses to help retired soldiers and spouses find work.",
                Eligibility = "Retiring or retired soldiers and their husband or wife.",
                RequiredDocuments = "Retirement Paper | School Certificate | Resume | ID Card",
                ApplicationProcess = "Pick a course on the DGR website and submit your name.",
                OfficialWebsite = "https://dgrindia.gov.in/"
            }
        };

        // Remove older differently-named entries if we renamed them cleanly
        var oldNames = new[] { "Housing & Posting Relocation Support", "Veerangana & Pension Assistance (SPARSH)", "Skill & Career Transition Support (DGR)" };
        var stale = db.WelfareSchemes.Where(s => oldNames.Contains(s.SchemeName)).ToList();
        if (stale.Count > 0)
        {
            db.WelfareSchemes.RemoveRange(stale);
        }

        foreach (var item in desiredSchemes)
        {
            var existing = db.WelfareSchemes.FirstOrDefault(s => s.SchemeName == item.SchemeName);
            if (existing is null)
            {
                db.WelfareSchemes.Add(item);
            }
            else
            {
                existing.Description = item.Description;
                existing.Eligibility = item.Eligibility;
                existing.RequiredDocuments = item.RequiredDocuments;
                existing.ApplicationProcess = item.ApplicationProcess;
                existing.Category = item.Category;
                existing.OfficialWebsite = item.OfficialWebsite;
            }
        }

        db.SaveChanges();
    }

    private static void SeedEmergencyContacts(AppDbContext db)
    {
        var desiredContacts = new List<EmergencyContact>
        {
            new()
            {
                ContactName = "National Emergency Helpline",
                ContactNumber = "112",
                ContactType = "Emergency",
                Description = "One emergency number across India for police, fire, and quick rescue.",
                AvailableHours = "24x7"
            },
            new()
            {
                ContactName = "Ambulance Service",
                ContactNumber = "108",
                ContactType = "Medical",
                Description = "Emergency ambulance support (service may vary by state).",
                AvailableHours = "24x7 (State-wise)"
            },
            new()
            {
                ContactName = "Fire & Rescue Service",
                ContactNumber = "101",
                ContactType = "Fire",
                Description = "Call for fire brigade and rescue help across India.",
                AvailableHours = "24x7"
            },
            new()
            {
                ContactName = "Women Helpline",
                ContactNumber = "181",
                ContactType = "Women Safety",
                Description = "24-hour toll-free helpline for women safety and urgent support.",
                AvailableHours = "24x7"
            },
            new()
            {
                ContactName = "Childline India",
                ContactNumber = "1098",
                ContactType = "Child Safety",
                Description = "24-hour helpline for any child who needs care or urgent help.",
                AvailableHours = "24x7"
            },
            new()
            {
                ContactName = "Patient & Mother Ambulance",
                ContactNumber = "102",
                ContactType = "Medical",
                Description = "Free ambulance service for mothers, newborn babies, and hospital drops.",
                AvailableHours = "24x7 (State-wise)"
            },
            new()
            {
                ContactName = "Disaster Management Helpline",
                ContactNumber = "1077",
                ContactType = "Disaster",
                Description = "District emergency help during floods, storms, or natural disasters.",
                AvailableHours = "24x7"
            }
        };

        foreach (var contact in desiredContacts)
        {
            var existing = db.EmergencyContacts.FirstOrDefault(c => c.ContactNumber == contact.ContactNumber);
            if (existing is null)
            {
                db.EmergencyContacts.Add(contact);
            }
            else
            {
                existing.ContactName = contact.ContactName;
                existing.ContactType = contact.ContactType;
                existing.Description = contact.Description;
                existing.AvailableHours = contact.AvailableHours;
            }
        }

        db.SaveChanges();
    }
}
