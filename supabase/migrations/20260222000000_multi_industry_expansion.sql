-- ==============================================================================
-- USAMONT MULTI-INDUSTRY EXPANSION MIGRATION
-- Education, Healthcare, and Light Industrial Staffing Schema
-- ==============================================================================

-- 1. ADD INDUSTRY COLUMN TO CLIENT LEADS
ALTER TABLE public.client_leads 
ADD COLUMN IF NOT EXISTS industry TEXT DEFAULT 'education' 
CHECK (industry IN ('education', 'healthcare', 'light_industrial'));

-- 2. ADD INDUSTRY COLUMN TO STAFFING REQUESTS
ALTER TABLE public.staffing_requests 
ADD COLUMN IF NOT EXISTS industry TEXT DEFAULT 'education' 
CHECK (industry IN ('education', 'healthcare', 'light_industrial'));

-- 3. ADD INDUSTRY & EXPAND CATEGORIES ON STAFFING REQUEST POSITIONS
ALTER TABLE public.staffing_request_positions 
ADD COLUMN IF NOT EXISTS industry TEXT DEFAULT 'education';

-- Drop restrictive old category check if present
ALTER TABLE public.staffing_request_positions 
DROP CONSTRAINT IF EXISTS staffing_request_positions_category_check;

-- 4. ADD INDUSTRY & EXPAND CATEGORIES ON CANDIDATES
ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS industry TEXT DEFAULT 'education';

ALTER TABLE public.candidates 
DROP CONSTRAINT IF EXISTS candidates_category_check;

-- 5. ADD INDUSTRY & EXPAND CATEGORIES ON JOBS
ALTER TABLE public.jobs 
ADD COLUMN IF NOT EXISTS industry TEXT DEFAULT 'education';

ALTER TABLE public.jobs 
DROP CONSTRAINT IF EXISTS jobs_category_check;

-- 6. CONTACT SUBMISSIONS TABLE (General and industry inquiries)
CREATE TABLE IF NOT EXISTS public.contact_submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    industry TEXT DEFAULT 'general' CHECK (industry IN ('general', 'education', 'healthcare', 'light_industrial')),
    subject TEXT,
    message TEXT NOT NULL,
    privacy_consent BOOLEAN NOT NULL DEFAULT FALSE,
    marketing_consent BOOLEAN DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'responded', 'archived')),
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. CONSENT AUDIT RECORDS TABLE (Compliance with US CTIA/TCPA guidelines)
CREATE TABLE IF NOT EXISTS public.consent_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT NOT NULL,
    phone TEXT,
    form_type TEXT NOT NULL, -- 'contact', 'staffing_request', 'candidate_application', 'job_apply'
    consent_type TEXT NOT NULL CHECK (consent_type IN ('privacy_terms', 'sms_marketing', 'email_marketing')),
    granted BOOLEAN NOT NULL DEFAULT TRUE,
    consent_version TEXT NOT NULL DEFAULT '2026.1',
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    opt_out_at TIMESTAMPTZ
);

-- 8. SECURITY AUDIT LOGS (Anti-abuse, rate limit events, auth logs)
CREATE TABLE IF NOT EXISTS public.security_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type TEXT NOT NULL, -- 'captcha_verified', 'captcha_failed', 'rate_limit_exceeded', 'admin_login_success', 'admin_login_failed'
    ip_address TEXT,
    user_agent TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_client_leads_industry ON public.client_leads(industry);
CREATE INDEX IF NOT EXISTS idx_staffing_requests_industry ON public.staffing_requests(industry);
CREATE INDEX IF NOT EXISTS idx_candidates_industry ON public.candidates(industry);
CREATE INDEX IF NOT EXISTS idx_jobs_industry ON public.jobs(industry);
CREATE INDEX IF NOT EXISTS idx_contact_submissions_status ON public.contact_submissions(status);
CREATE INDEX IF NOT EXISTS idx_consent_records_email ON public.consent_records(email);
CREATE INDEX IF NOT EXISTS idx_consent_records_phone ON public.consent_records(phone);

-- RLS POLICIES FOR NEW TABLES
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

-- Public can insert contact submissions
CREATE POLICY "Public can submit contact forms"
    ON public.contact_submissions
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (TRUE);

-- Staff can view and manage contact submissions
CREATE POLICY "Staff can view and manage contact submissions"
    ON public.contact_submissions
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
        )
    );

-- Public can record consent
CREATE POLICY "Public can log consents"
    ON public.consent_records
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (TRUE);

-- Staff can view consents
CREATE POLICY "Staff can view consents"
    ON public.consent_records
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
        )
    );

-- Service role only for security audit logs
CREATE POLICY "Staff can view security audit logs"
    ON public.security_audit_logs
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
            AND role IN ('super_admin', 'admin')
        )
    );
