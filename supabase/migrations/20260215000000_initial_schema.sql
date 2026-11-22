-- ==============================================================================
-- USAMONT EDUCATION STAFFING PLATFORM — POSTGRESQL SCHEMA MIGRATION
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES (Staff members, recruiters, admins)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE, -- linked to Supabase auth.users if available
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'sales', 'recruiter', 'recruitment_manager')),
    avatar_url TEXT,
    phone TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ORGANIZATIONS (Districts, charter networks, private schools)
CREATE TABLE IF NOT EXISTS public.organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    organization_type TEXT NOT NULL CHECK (organization_type IN ('public_district', 'charter_school', 'private_school', 'educational_org')),
    state TEXT NOT NULL,
    city TEXT NOT NULL,
    address TEXT,
    website TEXT,
    primary_contact_name TEXT,
    primary_contact_email TEXT,
    primary_contact_phone TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. CLIENT LEADS (School district inquiries and inbound requests)
CREATE TABLE IF NOT EXISTS public.client_leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
    contact_name TEXT NOT NULL,
    job_title TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    state TEXT NOT NULL,
    city TEXT NOT NULL,
    org_name TEXT NOT NULL,
    org_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new_inquiry' CHECK (
        status IN ('new_inquiry', 'contacted', 'qualified_lead', 'meeting_scheduled', 'proposal_agreement', 'active_client', 'closed_lost')
    ),
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    source TEXT DEFAULT 'website_inquiry',
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    landing_page TEXT,
    referrer TEXT,
    follow_up_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. STAFFING REQUESTS (Specific multi-position requirements submitted by districts)
CREATE TABLE IF NOT EXISTS public.staffing_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES public.client_leads(id) ON DELETE SET NULL,
    organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
    contact_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    state TEXT NOT NULL,
    city TEXT NOT NULL,
    expected_start_date DATE,
    contract_duration TEXT, -- e.g., 'Full Academic Year', 'Semester 1', 'Immediate / ASAP'
    work_arrangement TEXT DEFAULT 'On-site', -- 'On-site', 'Hybrid', 'Telepractice/Remote'
    schedule_type TEXT DEFAULT 'Full-time', -- 'Full-time', 'Part-time', 'Flexible'
    additional_requirements TEXT,
    status TEXT NOT NULL DEFAULT 'submitted' CHECK (
        status IN ('submitted', 'under_review', 'sourcing', 'partially_fulfilled', 'fulfilled', 'cancelled')
    ),
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. STAFFING REQUEST POSITIONS (Multi-vacancy breakdown per request)
CREATE TABLE IF NOT EXISTS public.staffing_request_positions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staffing_request_id UUID NOT NULL REFERENCES public.staffing_requests(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (
        category IN ('special_education', 'therapy', 'behavioral', 'school_psychology', 'classroom_support')
    ),
    role_title TEXT NOT NULL,
    vacancies_needed INTEGER NOT NULL DEFAULT 1 CHECK (vacancies_needed > 0),
    vacancies_filled INTEGER NOT NULL DEFAULT 0 CHECK (vacancies_filled >= 0),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. CANDIDATES (Educators, therapists, aides)
CREATE TABLE IF NOT EXISTS public.candidates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    current_state TEXT NOT NULL,
    preferred_work_location TEXT,
    category TEXT NOT NULL CHECK (
        category IN ('special_education', 'therapy', 'behavioral', 'school_psychology', 'classroom_support')
    ),
    primary_role TEXT NOT NULL,
    years_of_experience TEXT,
    highest_education TEXT,
    licenses_held TEXT,
    certifications_held TEXT,
    availability_date DATE,
    linkedin_url TEXT,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'new_application' CHECK (
        status IN ('new_application', 'under_review', 'screening', 'interview', 'credential_verification', 'qualified', 'submitted_to_client', 'selected', 'placed', 'rejected', 'withdrawn')
    ),
    assigned_recruiter UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. CANDIDATE DOCUMENTS (Resumes, transcripts, background clearances)
CREATE TABLE IF NOT EXISTS public.candidate_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL CHECK (
        document_type IN ('resume', 'license', 'certification', 'transcript', 'background_check', 'other')
    ),
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL, -- Path in private Supabase Storage
    file_size INTEGER,
    mime_type TEXT,
    uploaded_by_candidate BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. CANDIDATE CREDENTIALS (State licenses, certifications, Board approvals)
CREATE TABLE IF NOT EXISTS public.candidate_credentials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
    credential_type TEXT NOT NULL, -- e.g. 'State Teaching License - SPED', 'CCC-SLP', 'BCBA Certification'
    issuing_authority TEXT NOT NULL, -- e.g. 'California CTC', 'ASHA', 'BACB'
    credential_number TEXT,
    issue_date DATE,
    expiration_date DATE,
    verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
        verification_status IN ('unverified', 'pending', 'verified', 'expired', 'failed')
    ),
    verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. JOBS (Active and past school-based openings)
CREATE TABLE IF NOT EXISTS public.jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL CHECK (
        category IN ('special_education', 'therapy', 'behavioral', 'school_psychology', 'classroom_support')
    ),
    employment_type TEXT NOT NULL DEFAULT 'Contract', -- 'Contract', 'Full-time Contract', 'Part-time Contract'
    state TEXT NOT NULL,
    city TEXT NOT NULL,
    location_display TEXT NOT NULL,
    contract_duration TEXT NOT NULL,
    schedule TEXT NOT NULL, -- e.g. 'Monday - Friday (35 hrs/wk)'
    salary_range_display TEXT, -- Optional, e.g. '$42 - $55 / hour'
    description TEXT NOT NULL,
    responsibilities TEXT[] NOT NULL DEFAULT '{}',
    requirements TEXT[] NOT NULL DEFAULT '{}',
    certifications_required TEXT[] NOT NULL DEFAULT '{}',
    benefits TEXT[] NOT NULL DEFAULT '{}',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    application_deadline DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. APPLICATIONS (Candidate job submissions)
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
    candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
    reference_code TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'submitted' CHECK (
        status IN ('submitted', 'under_review', 'screening', 'interview', 'credential_verification', 'qualified', 'submitted_to_client', 'selected', 'placed', 'rejected', 'withdrawn')
    ),
    cover_letter TEXT,
    source TEXT DEFAULT 'job_board',
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. PLACEMENTS (Confirmed candidate placements in client schools)
CREATE TABLE IF NOT EXISTS public.placements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE RESTRICT,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
    staffing_request_id UUID REFERENCES public.staffing_requests(id) ON DELETE SET NULL,
    job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
    role_title TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    billing_rate NUMERIC(10, 2),
    pay_rate NUMERIC(10, 2),
    status TEXT NOT NULL DEFAULT 'active' CHECK (
        status IN ('active', 'completed', 'terminated_early')
    ),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. ACTIVITIES & NOTES (Audit trails, call logs, recruiter comments)
CREATE TABLE IF NOT EXISTS public.activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type TEXT NOT NULL CHECK (entity_type IN ('lead', 'candidate', 'application', 'staffing_request', 'job')),
    entity_id UUID NOT NULL,
    activity_type TEXT NOT NULL CHECK (activity_type IN ('call', 'email', 'meeting', 'note', 'status_change', 'document_uploaded')),
    title TEXT NOT NULL,
    description TEXT,
    performed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type TEXT NOT NULL CHECK (entity_type IN ('lead', 'candidate', 'application', 'staffing_request', 'organization')),
    entity_id UUID NOT NULL,
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    is_private BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. EMAIL LOGS (Transactional audit log)
CREATE TABLE IF NOT EXISTS public.email_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient_email TEXT NOT NULL,
    template_name TEXT NOT NULL,
    subject TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'queued')),
    error_message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_client_leads_status ON public.client_leads(status);
CREATE INDEX IF NOT EXISTS idx_staffing_requests_status ON public.staffing_requests(status);
CREATE INDEX IF NOT EXISTS idx_candidates_status ON public.candidates(status);
CREATE INDEX IF NOT EXISTS idx_candidates_email ON public.candidates(email);
CREATE INDEX IF NOT EXISTS idx_jobs_is_active ON public.jobs(is_active);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON public.jobs(category);
CREATE INDEX IF NOT EXISTS idx_jobs_slug ON public.jobs(slug);
CREATE INDEX IF NOT EXISTS idx_applications_job_id ON public.applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_candidate_id ON public.applications(candidate_id);
CREATE INDEX IF NOT EXISTS idx_activities_entity ON public.activities(entity_type, entity_id);
