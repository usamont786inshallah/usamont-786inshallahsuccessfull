-- Simplify staffing intake schema so streamlined 3-field Staffing Requests
-- (contact_name, organization_name, email) persist cleanly without requiring
-- optional operational fields (phone, state, city, job_title, org_type).

ALTER TABLE IF EXISTS public.client_leads
  ALTER COLUMN job_title DROP NOT NULL,
  ALTER COLUMN phone DROP NOT NULL,
  ALTER COLUMN state DROP NOT NULL,
  ALTER COLUMN city DROP NOT NULL,
  ALTER COLUMN org_type DROP NOT NULL;

ALTER TABLE IF EXISTS public.staffing_requests
  ADD COLUMN IF NOT EXISTS organization_name TEXT,
  ADD COLUMN IF NOT EXISTS source_page TEXT DEFAULT '/',
  ALTER COLUMN phone DROP NOT NULL,
  ALTER COLUMN state DROP NOT NULL,
  ALTER COLUMN city DROP NOT NULL;
