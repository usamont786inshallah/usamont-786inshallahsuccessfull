-- ==============================================================================
-- USAMONT ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Enable RLS on all tables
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

-- ------------------------------------------------------------------------------
-- 1. JOBS TABLE POLICIES (Public read for active jobs, Admin manage)
-- ------------------------------------------------------------------------------
-- Anyone (including unauthenticated visitors) can read active jobs
CREATE POLICY "Public can view active jobs"
    ON public.jobs
    FOR SELECT
    USING (is_active = TRUE);

-- Authenticated staff can view all jobs (active or inactive)
CREATE POLICY "Staff can view all jobs"
    ON public.jobs
    FOR SELECT
    TO authenticated
    USING (TRUE);

-- Authenticated staff with admin/recruiter roles can insert/update jobs
CREATE POLICY "Staff can manage jobs"
    ON public.jobs
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
            AND role IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
        )
    );

-- ------------------------------------------------------------------------------
-- 2. CLIENT LEADS & STAFFING REQUESTS (Public submit, Staff manage)
-- ------------------------------------------------------------------------------
-- Anyone can submit a staffing request / lead from the public website
CREATE POLICY "Public can submit client leads"
    ON public.client_leads
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (TRUE);

CREATE POLICY "Public can submit staffing requests"
    ON public.staffing_requests
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (TRUE);

CREATE POLICY "Public can submit staffing positions"
    ON public.staffing_request_positions
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (TRUE);

-- Only authenticated staff can read or update client leads
CREATE POLICY "Staff can view and manage client leads"
    ON public.client_leads
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
            AND role IN ('super_admin', 'admin', 'sales', 'recruitment_manager')
        )
    );

CREATE POLICY "Staff can view and manage staffing requests"
    ON public.staffing_requests
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Staff can view and manage staffing positions"
    ON public.staffing_request_positions
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
        )
    );

-- ------------------------------------------------------------------------------
-- 3. CANDIDATES & APPLICATIONS (Public apply, Recruiter/Staff manage)
-- ------------------------------------------------------------------------------
-- Candidates can create their profile via job application
CREATE POLICY "Public can submit candidate profile"
    ON public.candidates
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (TRUE);

-- Candidates can submit application
CREATE POLICY "Public can submit application"
    ON public.applications
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (TRUE);

-- Candidates can submit documents (resumes)
CREATE POLICY "Public can submit documents"
    ON public.candidate_documents
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (TRUE);

-- Candidates can never view other candidates (PUBLIC SELECT IS BLOCKED)
-- Only authenticated recruiters and admins can read candidate data
CREATE POLICY "Recruitment staff can view and manage candidates"
    ON public.candidates
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
            AND role IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
        )
    );

CREATE POLICY "Recruitment staff can view and manage applications"
    ON public.applications
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
            AND role IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
        )
    );

CREATE POLICY "Recruitment staff can view candidate documents"
    ON public.candidate_documents
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
            AND role IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
        )
    );

CREATE POLICY "Recruitment staff can view and manage credentials"
    ON public.candidate_credentials
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
            AND role IN ('super_admin', 'admin', 'recruitment_manager', 'recruiter')
        )
    );

-- ------------------------------------------------------------------------------
-- 4. ORGANIZATIONS, PLACEMENTS, ACTIVITIES & NOTES
-- ------------------------------------------------------------------------------
CREATE POLICY "Staff can view and manage organizations"
    ON public.organizations
    FOR ALL
    TO authenticated
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid()));

CREATE POLICY "Staff can view and manage placements"
    ON public.placements
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE user_id = auth.uid()
            AND role IN ('super_admin', 'admin', 'sales', 'recruitment_manager')
        )
    );

CREATE POLICY "Staff can view and manage activities"
    ON public.activities
    FOR ALL
    TO authenticated
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid()));

CREATE POLICY "Staff can view and manage notes"
    ON public.notes
    FOR ALL
    TO authenticated
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid()));

-- Profiles: Authenticated users can view profiles
CREATE POLICY "Authenticated users can view team profiles"
    ON public.profiles
    FOR SELECT
    TO authenticated
    USING (TRUE);
