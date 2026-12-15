# SAATHI — Soldier & Family Welfare Assistance Platform

> *Serving Those Who Serve Us.*  
> **One family. One support system. Every step guided.**

SAATHI is a full-stack web platform built on the **.NET Full Stack** (ASP.NET Core Web API + Angular + Entity Framework Core + SQLite) to help serving and retired defence personnel and their families easily discover welfare benefits, check document readiness, access 24x7 emergency helplines, manage trusted family contacts, and submit/track support requests.

---

## Key Features

1. **Role-Based Authentication (`AuthController` + JWT + PBKDF2)**
   - Secure registration and sign-in backed by SQLite `Users` table with salted PBKDF2-SHA256 password hashing and HMAC-SHA256 JWT tokens.
   - Separate **Family** and **Admin (Welfare Officer)** roles with route guards and 1-click demo credential autofill on `/login`.
2. **Smart Benefit Discovery & Document Readiness Checker (`/welfare`)**
   - Live search and category filtering (`Education`, `Healthcare`, `Family Support`, `Housing`, `Pension`, `Skill & Career`).
   - Interactive **Document Readiness Checklist** per scheme that calculates your live **Application Readiness Score (%)** and highlights missing documents.
3. **SAATHI Voice & Text Benefit Guide (`/dashboard` + `/api/BenefitGuide`)**
   - Bilingual **Hindi (`hi-IN`) & English (`en-IN`)** voice input/output via Web Speech API (`SpeechRecognition` & `SpeechSynthesis`), plus a text query bar and quick-prompt chips backed by SQLite scheme matching.
4. **Education Support Hub (`/education`)**
   - Verified guidance and direct links for **PMSS**, **Kendriya Sainik Board (KSB)**, **DESW**, and **National Scholarship Portal**.
5. **Emergency Connect & Trusted Family Network (`/emergency` & `/family`)**
   - Verified 24x7 pan-India helplines (`112`, `108`, `101`, `181`, `1098`, `102`, `1077`) with category filters and `tel:` quick-call links.
   - Personal **Trusted Family Contacts** directory persisted via `FamilyMembersController`.
6. **Support Request Tracking & Officer Review Console (`/request-tracking` & `/admin`)**
   - Families submit requests with category/priority and track live status updates (`Pending` → `In Progress` → `Resolved`) plus officer notes.
   - Welfare Officers manage all incoming requests with summary metrics, filters, and status updates.

---

## Tech Stack

- **Frontend:** Angular 22 (Standalone Components, Signals, `HttpClient`, `Router`), TypeScript, HTML5, CSS3
- **Backend:** C# / ASP.NET Core Web API (`.NET 10`), Entity Framework Core `10.0.16`, SQLite (`saathi360.db`)
- **Security:** PBKDF2-SHA256 password hashing, HMAC-SHA256 JWT, Angular route guards (`authGuard`, `adminGuard`), CORS restriction
- **Testing:** `xUnit` (`saathi-backend.Tests`) + `Vitest` (`ng test`)

---

## System Architecture

```mermaid
flowchart LR
    U["Family / Welfare Officer (Angular SPA :4200)"] -->|REST JSON + JWT| API["ASP.NET Core Web API (:5013)"]
    API --> AUTH["AuthController + PasswordService + TokenService"]
    API --> GUIDE["BenefitGuideController + BenefitGuideService"]
    API --> CRUD["WelfareSchemes / EmergencyContacts / SupportRequests / FamilyMembers"]
    AUTH --> EF["EF Core AppDbContext"]
    GUIDE --> EF
    CRUD --> EF
    EF --> DB[("SQLite (saathi360.db)")]
```

## Database Schema (ER Diagram)

```mermaid
erDiagram
    USERS ||--o{ SUPPORT_REQUESTS : submits
    USERS ||--o{ FAMILY_MEMBERS : saves
    USERS {
        int Id PK
        string FullName
        string Email
        string PasswordHash
        string PhoneNumber
        string Role
        datetime CreatedAt
    }
    WELFARE_SCHEMES {
        int Id PK
        string SchemeName
        string Category
        string Description
        string Eligibility
        string RequiredDocuments
        string ApplicationProcess
        string OfficialWebsite
    }
    EMERGENCY_CONTACTS {
        int Id PK
        string ContactName
        string ContactNumber
        string ContactType
        string Description
        string AvailableHours
    }
    SUPPORT_REQUESTS {
        int Id PK
        int UserId FK
        string RequestTitle
        string Description
        string RequestCategory
        string Priority
        string Status
        string AdminNotes
        datetime CreatedAt
        datetime UpdatedAt
    }
    FAMILY_MEMBERS {
        int Id PK
        int UserId FK
        string FullName
        string Relationship
        string PhoneNumber
        string EmergencyDetails
        datetime CreatedAt
    }
```

---

## Folder Structure

```text
saathi/
├── saathi-backend/          # ASP.NET Core .NET 10 Web API + EF Core + SQLite
│   ├── Controllers/         # Auth, BenefitGuide, WelfareSchemes, EmergencyContacts, SupportRequests, FamilyMembers
│   ├── Data/                # AppDbContext + DbSeeder
│   ├── DTOs/                # Auth, SupportRequest, BenefitGuide request/response DTOs
│   ├── Migrations/          # EF Core SQLite migrations
│   ├── Models/              # User, WelfareScheme, EmergencyContact, SupportRequest, FamilyMember
│   ├── Services/            # PasswordService, TokenService, BenefitGuideService
│   └── Program.cs
├── saathi-backend.Tests/    # xUnit unit & integration tests
├── saathi-frontend/         # Angular 22 standalone frontend
│   └── src/app/
│       ├── guards/          # authGuard, adminGuard
│       ├── pages/           # home, login, dashboard, welfare, education, emergency, request-tracking, family, admin
│       └── services/        # AuthService, WelfareScheme, EmergencyContact, SupportRequest, FamilyMemberService
└── README.md
```

---

## Getting Started (Local Run)

### 1. Start the Backend (`http://localhost:5013`)

```bash
cd saathi-backend
dotnet restore
dotnet run --urls http://localhost:5013
```

On startup, `DbSeeder` automatically applies EF Core migrations and seeds demo users, 6 welfare schemes, and 7 verified emergency helplines.

### 2. Start the Frontend (`http://localhost:4200`)

```bash
cd saathi-frontend
npm install
npm start
```

Open `http://localhost:4200` in Google Chrome.

---

## Demo Credentials

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Family Member** | `demo@saathi.in` | `Saathi@123` | Dashboard, Welfare, Education, Emergency, Family Contacts, Request Tracking |
| **Welfare Officer (Admin)** | `admin@saathi.in` | `Admin@123` | All Family features + Officer Review Panel (`/admin`) |

> To register a new Welfare Officer account via **Create Account**, use the development verification code: `SAATHI-OFFICER-2026` (configured via `OfficerInviteCode` in `appsettings.json`). Public login UI never exposes admin credentials or self-elevation.

---

## Running Tests & Production Builds

```bash
# Backend xUnit tests
dotnet test saathi-backend.Tests/saathi-backend.Tests.csproj

# Frontend Vitest unit tests
cd saathi-frontend && npx ng test --watch=false

# Frontend production build
cd saathi-frontend && npm run build
```

---

## Disclaimer

SAATHI is a hackathon prototype built with synthetic/demo records and publicly referenced official portals. It assists families with scheme discovery, document readiness, and contact access — it does not submit official government applications or automatically dispatch emergency services. Always verify final eligibility on official government portals (`ksb.gov.in`, `desw.gov.in`, `echs.gov.in`, `sparsh.defencepension.gov.in`) and call `112` in an emergency.
