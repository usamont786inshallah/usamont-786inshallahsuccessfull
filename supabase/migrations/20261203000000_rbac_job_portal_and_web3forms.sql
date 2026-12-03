-- ==============================================================================
-- USAMONT RBAC AUTH, ISOLATED JOB PORTAL & AUDIT MIGRATION
-- ==============================================================================

-- 1. EXPAND PROFILES ROLE CONSTRAINT TO INCLUDE 'job_poster'
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_role_check
CHECK (role IN ('super_admin', 'admin', 'sales', 'recruiter', 'recruitment_manager', 'job_poster'));

-- 2. EXTEND JOBS TABLE FOR DEDICATED JOB POSTING PORTAL
ALTER TABLE public.jobs
ADD COLUMN IF NOT EXISTS zip_code TEXT,
ADD COLUMN IF NOT EXISTS shift_hours TEXT,
ADD COLUMN IF NOT EXISTS credentials_summary TEXT,
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'closed')),
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Backfill existing jobs status from is_active
UPDATE public.jobs
SET status = CASE WHEN is_active THEN 'published' ELSE 'closed' END
WHERE status IS NULL OR (is_active = FALSE AND status = 'published');

CREATE INDEX IF NOT EXISTS idx_jobs_status ON public.jobs(status);

-- 3. EXTEND SECURITY AUDIT LOGS FOR ACTOR & TARGET TRACKING
ALTER TABLE public.security_audit_logs
ADD COLUMN IF NOT EXISTS actor_id UUID,
ADD COLUMN IF NOT EXISTS actor_email TEXT,
ADD COLUMN IF NOT EXISTS actor_role TEXT,
ADD COLUMN IF NOT EXISTS target_id TEXT;

CREATE INDEX IF NOT EXISTS idx_security_audit_logs_event ON public.security_audit_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_security_audit_logs_actor ON public.security_audit_logs(actor_id);

-- 4. HELPER FUNCTION TO CHECK CURRENT USER ROLE SAFELY
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM public.profiles
  WHERE user_id = auth.uid() AND is_active = TRUE
  LIMIT 1;
$$;

-- 5. RE-ENABLE STRICT ROW LEVEL SECURITY (RLS) ACROSS ALL TABLES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staffing_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staffing_request_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

-- 6. DROP LEGACY PERMISSIVE POLICIES BEFORE APPLYING STRICT RBAC POLICIES
DROP POLICY IF EXISTS "Public can view active jobs" ON public.jobs;
DROP POLICY IF EXISTS "Staff can view all jobs" ON public.jobs;
DROP POLICY IF EXISTS "Staff can manage jobs" ON public.jobs;
DROP POLICY IF EXISTS "Staff can view and manage client leads" ON public.client_leads;
DROP POLICY IF EXISTS "Staff can view and manage staffing requests" ON public.staffing_requests;
DROP POLICY IF EXISTS "Staff can view and manage staffing positions" ON public.staffing_request_positions;
DROP POLICY IF EXISTS "Recruitment staff can view and manage candidates" ON public.candidates;
DROP POLICY IF EXISTS "Recruitment staff can view and manage applications" ON public.applications;
DROP POLICY IF EXISTS "Recruitment staff can view candidate documents" ON public.candidate_documents;
DROP POLICY IF EXISTS "Recruitment staff can view and manage credentials" ON public.candidate_credentials;
DROP POLICY IF EXISTS "Staff can view and manage organizations" ON public.organizations;
DROP POLICY IF EXISTS "Staff can view and manage placements" ON public.placements;
DROP POLICY IF EXISTS "Staff can view and manage activities" ON public.activities;
DROP POLICY IF EXISTS "Staff can view and manage notes" ON public.notes;
DROP POLICY IF EXISTS "Authenticated users can view team profiles" ON public.profiles;
DROP POLICY IF EXISTS "Staff can view and manage contact submissions" ON public.contact_submissions;

-- 7. PROFILES POLICIES
-- Authenticated active users can view their own profile; super_admin & CRM managers can view directory
CREATE POLICY "Users can view own profile"
    ON public.profiles
    FOR SELECT
    TO authenticated
    USING (
        user_id = auth.uid()
        OR public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruiter', 'recruitment_manager')
    );

CREATE POLICY "Super admins can manage profiles"
    ON public.profiles
    FOR ALL
    TO authenticated
    USING (public.current_user_role() = 'super_admin')
    WITH CHECK (public.current_user_role() = 'super_admin');

-- 8. JOBS TABLE POLICIES (Public reads published jobs; job_poster & admins manage jobs)
CREATE POLICY "Public can view published jobs"
    ON public.jobs
    FOR SELECT
    USING (is_active = TRUE AND status = 'published');

CREATE POLICY "Authorized job managers can view all jobs"
    ON public.jobs
    FOR SELECT
    TO authenticated
    USING (
        public.current_user_role() IN ('super_admin', 'admin', 'job_poster', 'recruitment_manager', 'recruiter')
    );

CREATE POLICY "Job posters and admins can insert jobs"
    ON public.jobs
    FOR INSERT
    TO authenticated
    WITH CHECK (
        public.current_user_role() IN ('super_admin', 'admin', 'job_poster', 'recruitment_manager')
    );

CREATE POLICY "Job posters and admins can update jobs"
    ON public.jobs
    FOR UPDATE
    TO authenticated
    USING (
        public.current_user_role() IN ('super_admin', 'admin', 'job_poster', 'recruitment_manager')
    )
    WITH CHECK (
        public.current_user_role() IN ('super_admin', 'admin', 'job_poster', 'recruitment_manager')
    );

CREATE POLICY "Admins can delete jobs"
    ON public.jobs
    FOR DELETE
    TO authenticated
    USING (
        public.current_user_role() IN ('super_admin', 'admin')
    );

-- 9. CRM TABLES — STRICTLY BLOCKED FROM 'job_poster'
-- Client Leads
CREATE POLICY "CRM staff can manage client leads"
    ON public.client_leads
    FOR ALL
    TO authenticated
    USING (
        public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager', 'recruiter')
    )
    WITH CHECK (
        public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager', 'recruiter')
    );

-- Staffing Requests & Positions
CREATE POLICY "CRM staff can manage staffing requests"
    ON public.staffing_requests
    FOR ALL
    TO authenticated
    USING (
        public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager', 'recruiter')
    )
    WITH CHECK (
        public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager', 'recruiter')
    );

CREATE POLICY "CRM staff can manage staffing positions"
    ON public.staffing_request_positions
    FOR ALL
    TO authenticated
    USING (
        public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager', 'recruiter')
    )
    WITH CHECK (
        public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager', 'recruiter')
    );

-- Candidates, Applications, Documents, Credentials
CREATE POLICY "CRM recruitment staff can manage candidates"
    ON public.candidates
    FOR ALL
    TO authenticated
    USING (
        public.current_user_role() IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
    )
    WITH CHECK (
        public.current_user_role() IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
    );

CREATE POLICY "CRM recruitment staff can manage applications"
    ON public.applications
    FOR ALL
    TO authenticated
    USING (
        public.current_user_role() IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
    )
    WITH CHECK (
        public.current_user_role() IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
    );

CREATE POLICY "CRM recruitment staff can manage candidate documents"
    ON public.candidate_documents
    FOR ALL
    TO authenticated
    USING (
        public.current_user_role() IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
    )
    WITH CHECK (
        public.current_user_role() IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
    );

CREATE POLICY "CRM recruitment staff can manage credentials"
    ON public.candidate_credentials
    FOR ALL
    TO authenticated
    USING (
        public.current_user_role() IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
    )
    WITH CHECK (
        public.current_user_role() IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
    );

-- Organizations, Placements, Activities, Notes, Contact Submissions, Email Logs
CREATE POLICY "CRM staff can manage organizations"
    ON public.organizations
    FOR ALL
    TO authenticated
    USING (public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager', 'recruiter'));

CREATE POLICY "CRM staff can manage placements"
    ON public.placements
    FOR ALL
    TO authenticated
    USING (public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager'));

CREATE POLICY "CRM staff can manage activities"
    ON public.activities
    FOR ALL
    TO authenticated
    USING (public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager', 'recruiter'));

CREATE POLICY "CRM staff can manage notes"
    ON public.notes
    FOR ALL
    TO authenticated
    USING (public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager', 'recruiter'));

CREATE POLICY "CRM staff can manage contact submissions"
    ON public.contact_submissions
    FOR ALL
    TO authenticated
    USING (public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruitment_manager'));

CREATE POLICY "Super admins can view email logs"
    ON public.email_logs
    FOR SELECT
    TO authenticated
    USING (public.current_user_role() IN ('super_admin', 'admin'));

CREATE POLICY "Super admins can view security audit logs"
    ON public.security_audit_logs
    FOR SELECT
    TO authenticated
    USING (public.current_user_role() IN ('super_admin', 'admin'));

-- Authorized users (including job_poster) can insert job audit logs for their own actions
CREATE POLICY "Authenticated active staff can insert audit logs"
    ON public.security_audit_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (
        public.current_user_role() IN ('super_admin', 'admin', 'sales', 'recruiter', 'recruitment_manager', 'job_poster')
    );
