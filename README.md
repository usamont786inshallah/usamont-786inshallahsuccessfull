# Usamont — Education Workforce Platform

> **"The People Behind Better Education."**  
> A sophisticated, trustworthy US education workforce solutions platform, client acquisition engine, candidate recruitment portal, and custom CRM.

- **Primary Domain:** [https://usamont.com](https://usamont.com)
- **Primary Market:** United States
- **Business Model:** Contract / Temporary Education Staffing
- **Primary Audience:** US School Districts, Public Schools, Charter Networks, and Private Schools
- **Secondary Audience:** Certified Special Educators, Licensed School Therapists, Behavioral Specialists, and Classroom Aides

---

## 1. Architectural Highlights

- **Framework:** Astro 5 (Server-Side Rendering via `@astrojs/node` in standalone mode)
- **Component Model:** Astro for fast, zero-JS SEO public pages; React 19 for rich interactive islands (`RequestStaffForm`, `JobBoard`, `JobApplyForm`, `AdminCRM`, and `HeaderNav`)
- **Styling & Design System:** Tailwind CSS customized with an approved light, minimal, glossy palette:
  - Soft Ivory `#FBFAF7` (Main Background)
  - Pale Sage `#E9F0E9` (Secondary Background)
  - Mint Mist `#DCEAE4` (Soft Accent)
  - Powder Blush `#F5E8E5` (Decorative Accent)
  - Champagne `#E9E0D2` (Premium Detail)
  - Soft Forest `#657C72` (Primary CTA & Brand Accent)
  - Soft Charcoal `#414B46` (Primary Text)
  - Slate Muted `#78827C` (Secondary Text)
  - Border Subtlety `#E8EAE4`
- **Typography:** DM Serif Display (Google Fonts) for refined editorial headings; Plus Jakarta Sans for UI and readable body copy.
- **Database & Storage:** Supabase PostgreSQL with Row Level Security (RLS) policies, private candidate resume storage, and version-controlled SQL migrations.
- **Resilient Fallback Data Store:** Integrated in-memory seed store ensuring 100% interactive functionality out-of-the-box even before live Supabase credentials are plugged in.
- **Transactional Notifications:** Resend API integration with branded HTML templates and graceful development console auditing.

---

## 2. Complete Website Structure (All 20+ Routes)

### Public Pages
1. **Homepage** (`/`): 12 editorial sections including Hero, Who We Serve, Staffing Solutions, Education Workforce Challenges, Why Usamont, 5-Step Process, Live Openings, Candidate CTA, District CTA, FAQs, and Footer.
2. **Schools & Districts** (`/schools-districts/`): Major B2B pillar for HR directors, Special Education directors, and school principals.
3. **Staffing Solutions Overview** (`/staffing-solutions/`): Comprehensive overview of all 5 specialized disciplines.
4. **Special Education Staffing** (`/special-education-staffing/`): Dedicated SPED teachers, RSP, and intervention specialists.
5. **School-Based Therapy Staffing** (`/therapy-staffing/`): SLP, OT, and PT clinical workforce solutions.
6. **Behavioral Staffing** (`/behavioral-staffing/`): BCBA, RBT, behavior specialists, and school social workers.
7. **School Psychology Staffing** (`/school-psychology-staffing/`): Psychoeducational evaluation and triennial review staffing.
8. **Classroom Support Staffing** (`/classroom-support-staffing/`): Paraprofessionals, instructional assistants, and 1:1 aides.
9. **How It Works** (`/how-it-works/`): In-depth 5-step workflow from intake to ongoing placement coordination.
10. **About Us** (`/about/`): Brand philosophy, mission, and transparent growing partner positioning.
11. **Contact Us** (`/contact/`): Departmental desks, consultation request form, and operational notices.
12. **Resources / Insights** (`/resources/`): Knowledge base and thought leadership for school leaders.
13. **Individual Editorial Guides** (`/resources/[slug]/`): In-depth articles with schema.org `Article` JSON-LD.
14. **Privacy Policy** (`/privacy-policy/`): Compliant US privacy notice with FERPA safeguards.
15. **Terms of Use** (`/terms-of-use/`): Terms of service, candidate submission warranties, and disclaimers.

### Candidate & Job Portal
16. **Careers Overview** (`/careers/`): Educator proposition, W2 benefits, clinical support, and culture.
17. **Job Board** (`/jobs/`): Interactive search and multi-facet filtering (discipline, state, contract model) backed by live database jobs.
18. **Individual Job Detail** (`/jobs/[slug]/`): Dynamic position requirements, compensation, and valid Google `JobPosting` schema.
19. **Job Application** (`/apply/[jobSlug]/` & `/apply/`): Multi-field candidate submission with secure resume file upload.

### Client Acquisition Engine
20. **Request Staffing Support** (`/request-staff/`): Multi-step client acquisition wizard supporting dynamic multi-position selection, vacancy counts, start dates, server-side validation, and instant CRM synchronization.

### Operations & Custom CRM
21. **Custom Admin CRM** (`/admin/`): Full operational back-office managing client leads, staffing requests, candidate profiles, credential verification, job postings CRUD, and role-based access.

### Technical & SEO Routes
22. **Robots.txt** (`/robots.txt`): Controls search indexing while protecting `/admin/` and `/api/`.
23. **XML Sitemap** (`/sitemap.xml`): Automatically generated XML sitemap linking all public pages, jobs, and articles.

---

## 3. Database Schema & Supabase Setup

The database architecture is defined in version-controlled SQL files inside `supabase/migrations/`:

### A. Schema (`supabase/migrations/20260215000000_initial_schema.sql`)
- `profiles`: Internal staff (Admins, Recruiters, Sales)
- `organizations`: School districts, charter networks, private schools
- `client_leads`: Inbound district inquiries with pipeline status tracking
- `staffing_requests`: Multi-vacancy requirement headers
- `staffing_request_positions`: Multi-vacancy breakdown per discipline
- `candidates`: Educator and clinical professional profiles
- `candidate_documents`: Private resume and clearance file references
- `candidate_credentials`: State licenses, board certifications, expiration dates, and verification status
- `jobs`: School-based contract positions
- `applications`: Candidate submissions linked to jobs and reference codes
- `placements`: Confirmed school assignments
- `activities`: Timestamped audit trail for calls, meetings, notes, and status changes
- `notes`: Internal team comments
- `email_logs`: Transactional audit log

### B. Row Level Security (`supabase/migrations/20260215000001_rls_policies.sql`)
- Public visitors can only view active jobs (`is_active = true`) and submit inbound forms.
- Candidate resumes and sensitive credential documents are strictly blocked from public `SELECT` queries.
- Only authenticated recruitment and administrative personnel can access candidate dossiers.

### C. Demo Seed Data (`supabase/seed.sql`)
- Pre-populated with realistic US school contract jobs, demo districts, and candidates, all clearly tagged `[DEMO]`.

### D. Connecting to Your Live Supabase Project
1. Create a project at [https://supabase.com](https://supabase.com).
2. Run the SQL migrations in the Supabase SQL Editor:
   - Run `supabase/migrations/20260215000000_initial_schema.sql`
   - Run `supabase/migrations/20260215000001_rls_policies.sql`
   - (Optional) Run `supabase/seed.sql` for initial development data.
3. In Supabase Storage, create a **Private Bucket** named `candidate-resumes`.
4. Copy your project URL and keys to `.env`:
   ```bash
   PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-secret-service-role-key
   ```

---

## 4. Environment Variables (`.env.example`)

```bash
PUBLIC_SITE_URL=https://usamont.com

# Supabase
PUBLIC_SUPABASE_URL=https://your-project.supabase.co
PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-secret-service-role-key
SUPABASE_STORAGE_BUCKET_RESUMES=candidate-resumes

# Transactional Email (Resend)
RESEND_API_KEY=re_your_api_key_here
EMAIL_FROM=notifications@usamont.com
SALES_NOTIFICATION_EMAIL=staffing@usamont.com
RECRUITMENT_NOTIFICATION_EMAIL=careers@usamont.com

# Admin Security
ADMIN_SESSION_SECRET=usamont-secure-admin-session-salt-change-in-production

# Analytics
PUBLIC_GA_ID=G-XXXXXXXXXX
```

---

## 5. Local Development & Production Build

### Install Dependencies
```bash
npm install
```

### Run Local Development Server
```bash
npm run dev
```
Open `http://localhost:4321` in your browser.

### Run Production Build & Preview
```bash
npm run build
npm run preview
```
Or start the standalone Node server directly:
```bash
node ./dist/server/entry.mjs
```

---

## 6. Verified Workflows & QA Tests

The platform has been functionally verified against the required business workflows:

1. **Client Staffing Intake Test:**
   - Submitted multi-position requirement for `[TEST DISTRICT] Metro Apex School District` (2 SPED teachers + 1 SLP).
   - Server returned `200 OK` with generated `leadId` and `requestId`.
   - Record instantly surfaced in `/admin/` Client Leads pipeline and Staffing Requests ledger.
2. **Candidate Application Test:**
   - Submitted application for `Hannah Morales, CCC-SLP` with credentials and cover note.
   - Server returned `200 OK` with unique reference code `USAM-2026-6266`.
   - Record instantly populated candidate profile and application pipeline in `/admin/`.
3. **CRM Stage Progression Test:**
   - Updated lead stage to `meeting_scheduled`.
   - Updated application stage to `credential_verification`.
   - Real-time status update confirmed via `/api/admin/operations`.

---

## 7. Remaining Business Information & Operational Confirmations

Before opening nationwide commercial operations, the following items require confirmation from Usamont leadership:

1. **Official Legal Address & Headquarters:** Placeholders currently used (`100 Main Street, Suite 400`). Update in `src/lib/constants.ts` with confirmed corporate registration address.
2. **Direct Telephone Number:** Placeholder `(800) 555-8726` currently used. Connect official VoIP or PBX routing in `SITE_METADATA.phonePlaceholder`.
3. **State Operational Licensure Verification:** Ensure business registration and state staffing licenses are verified on a state-by-state basis as new district contracts are accepted.
4. **Resend Email Domain Authentication:** Add SPF, DKIM, and DMARC DNS records for `usamont.com` in your DNS provider to enable live transactional email delivery via Resend.
5. **Google Analytics 4 Measurement ID:** Add your GA4 ID to `.env` (`PUBLIC_GA_ID`) to track CTA conversions and recruitment funnel performance.
