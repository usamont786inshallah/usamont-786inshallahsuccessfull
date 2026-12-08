export type Industry = 'education' | 'healthcare' | 'light_industrial';

export type HealthcareDivision = 'nursing' | 'allied_health';

export type ProfessionalCategory = 
  // Education
  | 'special_education'
  | 'therapy'
  | 'behavioral'
  | 'school_psychology'
  | 'classroom_support'
  | 'teacher'
  | 'paraprofessional'
  // Healthcare
  | 'nursing'
  | 'allied_health'
  | 'locum_tenens'
  // Light Industrial
  | 'warehouse'
  | 'manufacturing'
  | 'production'
  | 'logistics'
  | 'distribution'
  // General / Fallback
  | string;

export type LeadStatus = 
  | 'new_inquiry'
  | 'contacted'
  | 'qualified_lead'
  | 'meeting_scheduled'
  | 'proposal_agreement'
  | 'active_client'
  | 'closed_lost';

export type StaffingRequestStatus = 
  | 'submitted'
  | 'under_review'
  | 'sourcing'
  | 'partially_fulfilled'
  | 'fulfilled'
  | 'cancelled';

export type CandidateStatus = 
  | 'submitted'
  | 'new_application'
  | 'under_review'
  | 'screening'
  | 'interview'
  | 'credential_verification'
  | 'qualified'
  | 'submitted_to_client'
  | 'selected'
  | 'placed'
  | 'rejected'
  | 'withdrawn';

export type VerificationStatus = 
  | 'unverified'
  | 'pending'
  | 'verified'
  | 'expired'
  | 'failed';

export type UserRole = 
  | 'super_admin'
  | 'admin'
  | 'sales'
  | 'recruiter'
  | 'recruitment_manager'
  | 'job_poster';

export type JobStatus = 'draft' | 'published' | 'closed';

export interface Profile {
  id: string;
  user_id?: string;
  full_name: string;
  email: string;
  role: UserRole;
  avatar_url?: string;
  phone?: string;
  is_active: boolean;
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  organization_type: 'public_district' | 'charter_school' | 'private_school' | 'educational_org' | 'hospital' | 'clinic' | 'facility' | 'warehouse_logistics' | 'manufacturing_plant' | string;
  state: string;
  city: string;
  address?: string;
  website?: string;
  primary_contact_name?: string;
  primary_contact_email?: string;
  primary_contact_phone?: string;
  notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface ClientLead {
  id: string;
  organization_id?: string;
  industry?: Industry;
  contact_name: string;
  job_title?: string;
  email: string;
  phone?: string;
  state?: string;
  city?: string;
  org_name: string;
  org_type?: string;
  status: LeadStatus;
  assigned_to?: string;
  source?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  landing_page?: string;
  referrer?: string;
  follow_up_date?: string;
  notes?: string;
  created_at: string;
  updated_at?: string;
  // Joins
  assigned_profile?: Profile;
  staffing_requests?: StaffingRequest[];
}

export interface StaffingRequestPosition {
  id: string;
  staffing_request_id: string;
  industry?: Industry;
  category: ProfessionalCategory;
  role_title: string;
  vacancies_needed: number;
  vacancies_filled: number;
  credentials_required?: string;
  hourly_budget?: string;
  notes?: string;
  created_at?: string;
}

export interface StaffingRequest {
  id: string;
  lead_id?: string;
  organization_id?: string;
  organization_name?: string;
  source_page?: string;
  industry?: Industry;
  contact_name: string;
  email: string;
  phone?: string;
  state?: string;
  city?: string;
  site_zip_code?: string;
  expected_start_date?: string;
  start_date?: string;
  end_date?: string;
  hours_per_week?: string;
  hours_per_day?: string;
  tax_model?: string;
  contract_duration?: string;
  work_arrangement?: string;
  schedule_type?: string;
  additional_requirements?: string;
  status: StaffingRequestStatus;
  assigned_to?: string;
  created_at: string;
  updated_at?: string;
  // Joins
  positions?: StaffingRequestPosition[];
  assigned_profile?: Profile;
}

export interface Job {
  id: string;
  title: string;
  slug: string;
  industry?: Industry;
  category: ProfessionalCategory;
  employment_type: string;
  state: string;
  city: string;
  zip_code?: string;
  location_display: string;
  contract_duration: string;
  schedule: string;
  shift_hours?: string;
  salary_range_display?: string;
  credentials_summary?: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  certifications_required: string[];
  benefits: string[];
  status?: JobStatus;
  is_active: boolean;
  is_featured: boolean;
  application_deadline?: string;
  created_by?: string;
  updated_by?: string;
  created_at: string;
  updated_at?: string;
}

export interface Candidate {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  current_state: string;
  preferred_work_location?: string;
  industry?: Industry;
  category: ProfessionalCategory;
  primary_role: string;
  years_of_experience?: string;
  highest_education?: string;
  tax_preference?: string;
  licenses_held?: string;
  certifications_held?: string;
  availability_date?: string;
  linkedin_url?: string;
  notes?: string;
  status: CandidateStatus;
  assigned_recruiter?: string;
  created_at: string;
  updated_at?: string;
  // Joins
  assigned_profile?: Profile;
  documents?: CandidateDocument[];
  credentials?: CandidateCredential[];
  applications?: Application[];
}

export interface CandidateDocument {
  id: string;
  candidate_id: string;
  document_type: 'resume' | 'license' | 'certification' | 'transcript' | 'background_check' | 'other';
  file_name: string;
  file_path: string;
  file_size?: number;
  mime_type?: string;
  uploaded_by_candidate: boolean;
  created_at: string;
}

export interface CandidateCredential {
  id: string;
  candidate_id: string;
  credential_type: string;
  issuing_authority: string;
  credential_number?: string;
  issue_date?: string;
  expiration_date?: string;
  verification_status: VerificationStatus;
  verified_by?: string;
  verified_at?: string;
  notes?: string;
  created_at: string;
}

export interface Application {
  id: string;
  job_id?: string;
  candidate_id: string;
  reference_code: string;
  status: CandidateStatus;
  cover_letter?: string;
  source?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  assigned_to?: string;
  notes?: string;
  created_at: string;
  updated_at?: string;
  // Joins
  job?: Job;
  candidate?: Candidate;
  assigned_profile?: Profile;
}

export interface Placement {
  id: string;
  candidate_id: string;
  organization_id: string;
  staffing_request_id?: string;
  job_id?: string;
  role_title: string;
  start_date: string;
  end_date?: string;
  billing_rate?: number;
  pay_rate?: number;
  status: 'active' | 'completed' | 'terminated_early';
  created_at: string;
  // Joins
  candidate?: Candidate;
  organization?: Organization;
}

export interface Activity {
  id: string;
  entity_type: 'lead' | 'candidate' | 'application' | 'staffing_request' | 'job';
  entity_id: string;
  activity_type: 'call' | 'email' | 'meeting' | 'note' | 'status_change' | 'document_uploaded';
  title: string;
  description?: string;
  performed_by?: string;
  created_at: string;
  profile?: Profile;
}

export interface InternalNote {
  id: string;
  entity_type: 'lead' | 'candidate' | 'application' | 'staffing_request' | 'organization';
  entity_id: string;
  author_id?: string;
  content: string;
  is_private: boolean;
  created_at: string;
  author?: Profile;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  phone?: string;
  industry?: Industry | 'general';
  subject?: string;
  message: string;
  privacy_consent: boolean;
  marketing_consent?: boolean;
  status: 'new' | 'reviewed' | 'responded' | 'archived';
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface ConsentRecord {
  id: string;
  email: string;
  phone?: string;
  form_type: string;
  consent_type: 'privacy_terms' | 'sms_marketing' | 'email_marketing';
  granted: boolean;
  consent_version: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  opt_out_at?: string;
}
