import { createClient } from '@supabase/supabase-js';
import type { Job, ClientLead, StaffingRequest, Candidate, Application, Placement, Profile, StaffingRequestPosition } from '@/types';

const getEnv = (key: string): string => {
  const metaVal = (import.meta.env as Record<string, any>)?.[key];
  if (typeof metaVal === 'string' && metaVal.trim()) return metaVal.trim();
  if (typeof process !== 'undefined' && process.env?.[key]) return String(process.env[key]).trim();
  return '';
};

const supabaseUrl = getEnv('PUBLIC_SUPABASE_URL');
const supabaseAnonKey = getEnv('PUBLIC_SUPABASE_ANON_KEY');
const supabaseServiceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');

export const isLiveSupabaseConfigured = 
  Boolean(supabaseUrl && supabaseUrl.startsWith('http') && !supabaseUrl.includes('mock-instance') && supabaseAnonKey && !supabaseAnonKey.includes('mock-'));

// Live Supabase Client (Anonymous for public-safe queries)
export const supabase = isLiveSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Live Supabase Admin Client (Server-side only with service role key)
export const supabaseAdmin = isLiveSupabaseConfigured && supabaseServiceRoleKey && !supabaseServiceRoleKey.includes('mock-')
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null;

// ==============================================================================
// IN-MEMORY SEED & STANDALONE RESILIENT DATA STORE
// Enables complete end-to-end functionality even before live Supabase credentials
// ==============================================================================

const initialJobs: Job[] = [
  {
    id: '11111111-1111-1111-1111-111111110001',
    title: 'Special Education Teacher (Resource Specialist / RSP)',
    slug: 'special-education-teacher-resource-charlotte-nc',
    category: 'special_education',
    employment_type: 'Contract',
    state: 'NC',
    city: 'Charlotte',
    location_display: 'Charlotte, NC (School-Based)',
    contract_duration: 'Full Academic Year (2026–2027)',
    schedule: 'Monday – Friday, 37.5 hours/week',
    salary_range_display: '$44 – $54 / hour (Contract)',
    description: 'Contract opportunity supporting mild-to-moderate K-8 students across resource pull-out and push-in instructional models. In this role, you will collaborate with general education faculty and school multidisciplinary teams to design and implement Individualized Education Programs (IEPs).',
    responsibilities: [
      'Develop, write, and monitor compliance for student IEP goals and progress metrics',
      'Provide specialized academic instruction in small groups and co-teaching environments',
      'Administer formal academic assessments and contribute to initial triennial evaluations',
      'Facilitate annual IEP meetings with parents, district specialists, and administration',
      'Direct and supervise assigned classroom paraprofessionals and instructional aides'
    ],
    requirements: [
      "Bachelor's or Master's degree in Special Education or related education field",
      'Valid North Carolina Exceptional Children / Special Education General Curriculum teaching license (or verified reciprocity eligibility)',
      'Demonstrated experience with IEP writing software (e.g. ECATS) and compliance guidelines',
      'Satisfactory completion of comprehensive federal & state criminal background checks'
    ],
    certifications_required: ['North Carolina Teaching License (General Curriculum SPED)'],
    benefits: ['Weekly direct deposit payroll', 'Dedicated coordinator support', 'Streamlined onboarding'],
    is_active: true,
    is_featured: true,
    application_deadline: '2026-08-15',
    created_at: new Date().toISOString()
  },
  {
    id: '11111111-1111-1111-1111-111111110002',
    title: 'Speech-Language Pathologist (CCC-SLP)',
    slug: 'speech-language-pathologist-phoenix-az',
    category: 'therapy',
    employment_type: 'Contract',
    state: 'AZ',
    city: 'Phoenix',
    location_display: 'Phoenix, AZ (On-Site District Assignment)',
    contract_duration: 'Academic Year 2026–2027',
    schedule: 'Monday – Friday, 35 hours/week',
    salary_range_display: '$52 – $62 / hour (Contract)',
    description: 'Immediate contract position for a licensed Speech-Language Pathologist providing comprehensive diagnostic and therapeutic speech-language services for elementary and middle school students.',
    responsibilities: [
      'Conduct speech, language, and pragmatic communication evaluations for students referred for special education',
      'Formulate measurable IEP goals and implement evidence-based articulation and language therapies',
      'Collaborate with teachers and parents to support communicative competence in classroom routines',
      'Maintain timely clinical documentation and Medicaid billing logs compliant with state standards'
    ],
    requirements: [
      "Master's degree in Speech-Language Pathology or Communication Sciences and Disorders",
      'Active Arizona Department of Health Services Speech-Language Pathologist License',
      'Arizona Department of Education SLP Certificate & IVP Fingerprint Clearance Card',
      'Certificate of Clinical Competence (ASHA CCC-SLP) preferred; strong CF candidates considered'
    ],
    certifications_required: ['ASHA CCC-SLP', 'Arizona State SLP License', 'Arizona IVP Fingerprint Card'],
    benefits: ['Competitive hourly compensation', 'District onboarding coordination', 'Weekly direct deposit payroll'],
    is_active: true,
    is_featured: true,
    application_deadline: '2026-08-01',
    created_at: new Date().toISOString()
  },
  {
    id: '11111111-1111-1111-1111-111111110003',
    title: 'Occupational Therapist (School-Based)',
    slug: 'occupational-therapist-dallas-tx',
    category: 'therapy',
    employment_type: 'Contract',
    state: 'TX',
    city: 'Dallas',
    location_display: 'Dallas, TX (Multi-Campus District Itinerant)',
    contract_duration: 'Full School Year',
    schedule: 'Monday – Friday, 37.5 hours/week',
    salary_range_display: '$48 – $58 / hour (Contract)',
    description: 'Seeking an experienced school-based Occupational Therapist to provide evaluation and intervention services targeting fine motor, visual motor integration, sensory regulation, and self-care accessibility in the educational environment.',
    responsibilities: [
      'Perform functional school-based OT assessments and write objective evaluation reports',
      'Provide direct and consultative occupational therapy services outlined in student IEPs and 504 plans',
      'Recommend and fabricate assistive adaptations and sensory accommodation strategies for classrooms',
      'Supervise Certified Occupational Therapy Assistants (COTAs) as assigned by district leadership'
    ],
    requirements: [
      "Master's or Doctorate in Occupational Therapy from an ACOTE-accredited institution",
      'Current Texas Board of Occupational Therapy Examiners (TBOTE) license',
      'National Board for Certification in Occupational Therapy (NBCOT) registration',
      'Prior experience in pediatric or school district environments preferred'
    ],
    certifications_required: ['Texas TBOTE License', 'NBCOT Certification'],
    benefits: ['Travel/itinerant mileage reimbursement (where approved)', 'Weekly direct deposit', 'Coordinator support'],
    is_active: true,
    is_featured: false,
    application_deadline: '2026-09-01',
    created_at: new Date().toISOString()
  },
  {
    id: '11111111-1111-1111-1111-111111110004',
    title: 'Board-Certified Behavior Analyst (BCBA)',
    slug: 'board-certified-behavior-analyst-atlanta-ga',
    category: 'behavioral',
    employment_type: 'Contract',
    state: 'GA',
    city: 'Atlanta',
    location_display: 'Metro Atlanta, GA (District Support)',
    contract_duration: 'Semester / Full Year Option',
    schedule: 'Monday – Friday, 40 hours/week',
    salary_range_display: '$55 – $68 / hour (Contract)',
    description: 'Dynamic opportunity for a certified BCBA to conduct Functional Behavior Assessments (FBAs), author Behavior Intervention Plans (BIPs), and mentor classroom paraprofessionals across specialized autism and emotional support programs.',
    responsibilities: [
      'Conduct Functional Behavior Assessments (FBAs) and structured behavioral observations',
      'Design individualized, positive behavior intervention plans (BIPs) compliant with state IDEA guidelines',
      'Train teachers, special education staff, and registered behavior technicians in de-escalation protocols',
      'Analyze behavioral data to evaluate intervention efficacy and adjust strategies periodically'
    ],
    requirements: [
      "Master's degree in Applied Behavior Analysis, Psychology, or Special Education",
      'Current certification in good standing with the Behavior Analyst Certification Board (BACB)',
      'Demonstrated background working in educational settings and multidisciplinary teams',
      'Strong interpersonal communication and clinical documentation skills'
    ],
    certifications_required: ['BACB Board Certified Behavior Analyst (BCBA)'],
    benefits: ['Dedicated administrative coordinator', 'Weekly direct deposit payroll'],
    is_active: true,
    is_featured: true,
    application_deadline: '2026-08-20',
    created_at: new Date().toISOString()
  },
  {
    id: '11111111-1111-1111-1111-111111110005',
    title: 'School Psychologist (Psychoeducational Evaluator)',
    slug: 'school-psychologist-columbus-oh',
    category: 'school_psychology',
    employment_type: 'Contract',
    state: 'OH',
    city: 'Columbus',
    location_display: 'Columbus, OH (District Assignment)',
    contract_duration: 'Full Academic Year',
    schedule: 'Monday – Friday, 35 hours/week',
    salary_range_display: '$50 – $64 / hour (Contract)',
    description: 'Dedicated school psychologist needed to execute comprehensive psychoeducational assessments, determine special education eligibility, and consult with intervention assistance teams.',
    responsibilities: [
      'Administer cognitive, academic, and behavioral evaluation batteries (WISC-V, Woodcock-Johnson, BASC-3)',
      'Synthesize assessment results into comprehensive Evaluation Team Reports (ETR)',
      'Present diagnostic findings and interpret psychological evaluations at parent conferences',
      'Provide crisis intervention guidance and short-term mental health counseling as needed'
    ],
    requirements: [
      'Specialist (Ed.S.) or Doctoral degree in School Psychology from an NASP-approved program',
      'Valid Ohio Department of Education Pupil Personnel License (School Psychologist)',
      'Proficiency in standard psychometric testing batteries and special education law',
      'Clean background check and fingerprint clearance'
    ],
    certifications_required: ['Ohio ODE School Psychologist License', 'NCSP preferred'],
    benefits: ['Evaluation materials provided', 'Weekly direct deposit', 'Flexible schedule options'],
    is_active: true,
    is_featured: false,
    application_deadline: '2026-08-30',
    created_at: new Date().toISOString()
  },
  {
    id: '11111111-1111-1111-1111-111111110006',
    title: 'Special Education Paraprofessional / Instructional Aide',
    slug: 'special-education-paraprofessional-denver-co',
    category: 'classroom_support',
    employment_type: 'Contract',
    state: 'CO',
    city: 'Denver',
    location_display: 'Denver, CO (Elementary School)',
    contract_duration: 'Academic Year 2026–2027',
    schedule: 'Monday – Friday, 32.5 hours/week',
    salary_range_display: '$22 – $27 / hour (Contract)',
    description: 'Rewarding school-based position providing 1-on-1 and small group instructional and behavioral support for students with autism and developmental disabilities under teacher supervision.',
    responsibilities: [
      'Assist lead special education teacher in executing small group instruction and guided learning',
      'Support student self-regulation, transitions between classrooms, and inclusion activities',
      'Record daily objective behavioral tracking data as directed by the case manager',
      'Assist with personal care, mobility, and safety supervision during lunch, recess, and arrivals'
    ],
    requirements: [
      'High School Diploma required; Associate Degree or 48+ college semester credits preferred',
      'State Paraprofessional Certification / Praxis ParaPro test passing score',
      'Patience, strong communication, and dedication to supporting neurodivergent learners',
      'CPR and First Aid certification (or willingness to obtain before start date)'
    ],
    certifications_required: ['State Paraprofessional Credential or ParaPro Passing Score', 'CPR/First Aid'],
    benefits: ['Consistent school calendar hours', 'Weekly pay', 'Supportive school leadership team'],
    is_active: true,
    is_featured: true,
    application_deadline: '2026-08-10',
    created_at: new Date().toISOString()
  },
  {
    id: '11111111-1111-1111-1111-111111110006',
    title: 'Registered Nurse (RN) — Intensive Care Unit (ICU)',
    slug: 'registered-nurse-icu-atlanta-ga',
    industry: 'healthcare',
    category: 'nursing',
    employment_type: 'Contract / Travel',
    state: 'GA',
    city: 'Atlanta',
    location_display: 'Atlanta, GA (Metro Hospital System)',
    contract_duration: '13-Week Contract Assignment',
    schedule: '3x12-Hour Night Shifts (7 PM – 7 AM)',
    salary_range_display: '$62 – $74 / hour (Contract)',
    description: 'Immediate acute care travel/contract opportunity for an experienced ICU Registered Nurse. You will provide intensive bedside care to high-acuity medical and surgical patients requiring hemodynamic monitoring and mechanical ventilation.',
    responsibilities: [
      'Manage multiple vasoactive infusions, arterial lines, and invasive hemodynamic monitors',
      'Assess and titrate mechanical ventilation in collaboration with respiratory therapists',
      'Document continuous telemetry and clinical care plans in Epic EHR'
    ],
    requirements: [
      'Active Georgia RN License or valid eNLC Multistate Compact License',
      'AHA BLS and ACLS certifications required; CCRN preferred',
      'Minimum 2 years of recent acute hospital ICU nursing experience'
    ],
    certifications_required: ['Georgia RN License / eNLC', 'AHA BLS', 'AHA ACLS'],
    benefits: ['Weekly direct deposit', 'Dedicated staffing coordinator', 'Travel or local assignment options'],
    is_active: true,
    is_featured: true,
    application_deadline: '2026-09-01',
    created_at: new Date().toISOString()
  },
  {
    id: '11111111-1111-1111-1111-111111110007',
    title: 'Forklift Operator & Logistics Material Handler',
    slug: 'forklift-operator-logistics-dallas-tx',
    industry: 'light_industrial',
    category: 'warehouse',
    employment_type: 'Temp-to-Hire',
    state: 'TX',
    city: 'Dallas',
    location_display: 'Dallas, TX (DFW Distribution Hub)',
    contract_duration: 'Ongoing / Temp-to-Hire (90 Days)',
    schedule: 'Monday – Friday, 1st Shift (7 AM – 3:30 PM)',
    salary_range_display: '$21 – $25 / hour (Temp-to-Hire)',
    description: 'High-volume logistics distribution center seeking certified forklift operators for reach trucks, sit-down forklifts, and RF-scanner order replenishment.',
    responsibilities: [
      'Safely operate reach trucks and sit-down electric forklifts in compliance with OSHA standards',
      'Perform inbound put-away, outbound staging, and RF scanner inventory confirmation',
      'Conduct daily pre-shift forklift safety inspections and maintain warehouse cleanliness'
    ],
    requirements: [
      'OSHA Forklift Operator Certification (Stand-Up Reach or Sit-Down)',
      'Minimum 1 year of recent experience in high-volume warehouse fulfillment',
      'Ability to lift up to 50 lbs safely and complete client onboarding requirements'
    ],
    certifications_required: ['OSHA Forklift Certification'],
    benefits: ['Weekly pay via direct deposit', 'Overtime eligibility (1.5x)', 'Direct-hire conversion option'],
    is_active: true,
    is_featured: true,
    application_deadline: '2026-08-30',
    created_at: new Date().toISOString()
  }
];

const initialProfiles: Profile[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    full_name: 'Admin Team',
    email: 'admin@usamont.com',
    role: 'super_admin',
    phone: '(800) 555-0100',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    full_name: 'Sarah Miller',
    email: 'sarah.m@usamont.com',
    role: 'recruitment_manager',
    phone: '(800) 555-0101',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    full_name: 'David Vance',
    email: 'david.v@usamont.com',
    role: 'sales',
    phone: '(800) 555-0102',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: '00000000-0000-0000-0000-000000000004',
    full_name: 'Elena Brooks',
    email: 'jobs.coordinator@usamont.com',
    role: 'job_poster',
    phone: '(800) 555-0103',
    is_active: true,
    created_at: new Date().toISOString()
  }
];

const initialLeads: ClientLead[] = [
  {
    id: '33333333-3333-3333-3333-333333330001',
    contact_name: 'Dr. Evelyn Carter',
    job_title: 'Director of Exceptional Children',
    email: 'ecarter@demo-oakridge.k12.nc.us',
    phone: '(919) 555-0144',
    state: 'NC',
    city: 'Raleigh',
    org_name: '[DEMO] Oakridge Consolidated School District',
    org_type: 'public_district',
    status: 'qualified_lead',
    assigned_to: '00000000-0000-0000-0000-000000000003',
    source: 'website_staffing_request',
    notes: '[DEMO] Expressed urgent need for 2 SPED teachers and 1 SLP starting in August.',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: '33333333-3333-3333-3333-333333330002',
    contact_name: 'Marcus Brody',
    job_title: 'Director of Human Resources',
    email: 'mbrody@demo-horizonschools.org',
    phone: '(614) 555-0188',
    state: 'OH',
    city: 'Columbus',
    org_name: '[DEMO] Horizon Science Academy Charter Network',
    org_type: 'charter_school',
    status: 'meeting_scheduled',
    assigned_to: '00000000-0000-0000-0000-000000000003',
    source: 'website_staffing_request',
    notes: '[DEMO] Introductory video call scheduled for Friday at 10:00 AM EST.',
    created_at: new Date(Date.now() - 86400000 * 4).toISOString()
  },
  {
    id: '33333333-3333-3333-3333-333333330003',
    contact_name: 'Angela Simmons, RN, BSN',
    job_title: 'Director of Clinical Nursing Resources',
    email: 'asimmons@demo-piedmonthealth.org',
    phone: '(404) 555-0211',
    state: 'GA',
    city: 'Atlanta',
    org_name: '[DEMO] Piedmont Regional Health System',
    org_type: 'hospital',
    industry: 'healthcare',
    status: 'new_inquiry',
    assigned_to: '00000000-0000-0000-0000-000000000003',
    source: 'website_staffing_request',
    notes: '[DEMO] Inquiring about 13-week block travel RN contracts for ICU and Med-Surg night rotations.',
    created_at: new Date(Date.now() - 86400000 * 1).toISOString()
  },
  {
    id: '33333333-3333-3333-3333-333333330004',
    contact_name: 'Robert Thornton',
    job_title: 'VP of Distribution Operations',
    email: 'rthornton@demo-apexlogistics.com',
    phone: '(972) 555-0322',
    state: 'TX',
    city: 'Dallas',
    org_name: '[DEMO] Apex Supply Chain Solutions',
    org_type: 'warehouse_logistics',
    industry: 'light_industrial',
    status: 'contacted',
    assigned_to: '00000000-0000-0000-0000-000000000003',
    source: 'website_staffing_request',
    notes: '[DEMO] Need 15 certified reach truck operators and 2 inventory coordinators for Q3 fulfillment ramp.',
    created_at: new Date(Date.now() - 86400000 * 3).toISOString()
  }
];

const initialStaffingRequests: StaffingRequest[] = [
  {
    id: '44444444-4444-4444-4444-444444440001',
    lead_id: '33333333-3333-3333-3333-333333330001',
    contact_name: 'Dr. Evelyn Carter',
    email: 'ecarter@demo-oakridge.k12.nc.us',
    phone: '(919) 555-0144',
    state: 'NC',
    city: 'Raleigh',
    expected_start_date: '2026-08-15',
    contract_duration: 'Full Academic Year (2026–2027)',
    work_arrangement: 'On-site Campus Placement',
    schedule_type: 'Full-time',
    additional_requirements: '[DEMO] Candidates must possess North Carolina General Curriculum credentials before August 1st orientation.',
    status: 'sourcing',
    assigned_to: '00000000-0000-0000-0000-000000000002',
    positions: [
      {
        id: '55555555-5555-5555-5555-555555550001',
        staffing_request_id: '44444444-4444-4444-4444-444444440001',
        category: 'special_education',
        role_title: 'Special Education Teacher (Resource)',
        vacancies_needed: 2,
        vacancies_filled: 0,
        notes: '[DEMO] Elementary & Middle School caseloads'
      },
      {
        id: '55555555-5555-5555-5555-555555550002',
        staffing_request_id: '44444444-4444-4444-4444-444444440001',
        category: 'therapy',
        role_title: 'Speech-Language Pathologist (CCC-SLP)',
        vacancies_needed: 1,
        vacancies_filled: 0,
        notes: '[DEMO] Itinerant across two elementary schools'
      }
    ],
    created_at: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: '44444444-4444-4444-4444-444444440002',
    lead_id: '33333333-3333-3333-3333-333333330003',
    industry: 'healthcare',
    contact_name: 'Angela Simmons, RN, BSN',
    email: 'asimmons@demo-piedmonthealth.org',
    phone: '(404) 555-0211',
    state: 'GA',
    city: 'Atlanta',
    expected_start_date: '2026-07-01',
    contract_duration: '13-Week Travel Contract',
    work_arrangement: 'Hospital Inpatient On-site',
    schedule_type: 'Night Shift (3x12 hrs)',
    additional_requirements: '[DEMO] Georgia or compact RN license, active ACLS, minimum 2 yrs ICU bedside experience.',
    status: 'under_review',
    assigned_to: '00000000-0000-0000-0000-000000000002',
    positions: [
      {
        id: '55555555-5555-5555-5555-555555550003',
        staffing_request_id: '44444444-4444-4444-4444-444444440002',
        industry: 'healthcare',
        category: 'nursing',
        role_title: 'Critical Care / ICU Registered Nurse',
        vacancies_needed: 4,
        vacancies_filled: 0,
        notes: '[DEMO] Night shift rotations in Medical ICU'
      }
    ],
    created_at: new Date(Date.now() - 86400000 * 1).toISOString()
  },
  {
    id: '44444444-4444-4444-4444-444444440003',
    lead_id: '33333333-3333-3333-3333-333333330004',
    industry: 'light_industrial',
    contact_name: 'Robert Thornton',
    email: 'rthornton@demo-apexlogistics.com',
    phone: '(972) 555-0322',
    state: 'TX',
    city: 'Dallas',
    expected_start_date: '2026-06-15',
    contract_duration: 'Temp-to-Hire (90-day trial)',
    work_arrangement: 'Distribution Facility On-site',
    schedule_type: 'Full-time (1st & 2nd shift)',
    additional_requirements: '[DEMO] OSHA certification verification, safety boots required, E-Verify verification.',
    status: 'sourcing',
    assigned_to: '00000000-0000-0000-0000-000000000002',
    positions: [
      {
        id: '55555555-5555-5555-5555-555555550004',
        staffing_request_id: '44444444-4444-4444-4444-444444440003',
        industry: 'light_industrial',
        category: 'warehouse',
        role_title: 'Stand-Up Reach Forklift Operator',
        vacancies_needed: 10,
        vacancies_filled: 2,
        notes: '[DEMO] High-bay inventory replenishment'
      }
    ],
    created_at: new Date(Date.now() - 86400000 * 3).toISOString()
  }
];

const initialCandidates: Candidate[] = [
  {
    id: '66666666-6666-6666-6666-666666660001',
    full_name: 'Jessica Reynolds, M.Ed.',
    email: 'jessica.reynolds@demo-candidate.com',
    phone: '(704) 555-0199',
    current_state: 'NC',
    preferred_work_location: 'Charlotte or Raleigh metro',
    category: 'special_education',
    primary_role: 'Special Education Teacher (Resource / Inclusion)',
    years_of_experience: '6 years',
    highest_education: "Master of Education in Special Education (UNCC)",
    licenses_held: 'NC Standard Professional II - Special Education General Curriculum (K-12)',
    certifications_held: 'Wilson Reading System Level 1 Certified',
    availability_date: '2026-08-01',
    linkedin_url: 'https://linkedin.com/in/demo-jessica-reynolds',
    notes: '[DEMO] Strong IEP leadership background, highly recommended by prior district supervisor.',
    status: 'credential_verification',
    assigned_recruiter: '00000000-0000-0000-0000-000000000002',
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    documents: [
      {
        id: '77777777-7777-7777-7777-777777770001',
        candidate_id: '66666666-6666-6666-6666-666666660001',
        document_type: 'resume',
        file_name: 'Jessica_Reynolds_SPED_Resume.pdf',
        file_path: 'resumes/demo_jessica_reynolds_resume.pdf',
        file_size: 142000,
        mime_type: 'application/pdf',
        uploaded_by_candidate: true,
        created_at: new Date(Date.now() - 86400000 * 5).toISOString()
      }
    ],
    credentials: [
      {
        id: '88888888-8888-8888-8888-888888880001',
        candidate_id: '66666666-6666-6666-6666-666666660001',
        credential_type: 'North Carolina SPED Teaching License',
        issuing_authority: 'NCDPI (North Carolina Dept of Public Instruction)',
        credential_number: 'NC-SPED-98231',
        issue_date: '2022-07-01',
        expiration_date: '2027-06-30',
        verification_status: 'verified',
        verified_by: '00000000-0000-0000-0000-000000000002',
        verified_at: new Date().toISOString(),
        created_at: new Date().toISOString()
      }
    ]
  },
  {
    id: '66666666-6666-6666-6666-666666660002',
    full_name: 'Daniel Alvarez, M.S., CCC-SLP',
    email: 'daniel.alvarez@demo-candidate.com',
    phone: '(480) 555-0172',
    current_state: 'AZ',
    preferred_work_location: 'Phoenix Metropolitan Area',
    category: 'therapy',
    primary_role: 'Speech-Language Pathologist',
    years_of_experience: '4 years',
    highest_education: "Master of Science in Communication Disorders (ASU)",
    licenses_held: 'Arizona Department of Health Services SLP License',
    certifications_held: 'ASHA CCC-SLP, Arizona IVP Fingerprint Clearance',
    availability_date: '2026-08-10',
    linkedin_url: 'https://linkedin.com/in/demo-daniel-alvarez',
    notes: '[DEMO] Bilingual English/Spanish, pediatric and school speech therapy evaluation specialist.',
    status: 'screening',
    assigned_recruiter: '00000000-0000-0000-0000-000000000002',
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    documents: [
      {
        id: '77777777-7777-7777-7777-777777770002',
        candidate_id: '66666666-6666-6666-6666-666666660002',
        document_type: 'resume',
        file_name: 'Daniel_Alvarez_SLP_Resume.pdf',
        file_path: 'resumes/demo_daniel_alvarez_resume.pdf',
        file_size: 198000,
        mime_type: 'application/pdf',
        uploaded_by_candidate: true,
        created_at: new Date(Date.now() - 86400000 * 3).toISOString()
      }
    ],
    credentials: [
      {
        id: '88888888-8888-8888-8888-888888880002',
        candidate_id: '66666666-6666-6666-6666-666666660002',
        credential_type: 'ASHA Certificate of Clinical Competence (CCC-SLP)',
        issuing_authority: 'American Speech-Language-Hearing Association',
        credential_number: '14392811',
        issue_date: '2023-01-15',
        expiration_date: '2026-12-31',
        verification_status: 'verified',
        verified_by: '00000000-0000-0000-0000-000000000002',
        verified_at: new Date().toISOString(),
        created_at: new Date().toISOString()
      }
    ]
  }
];

const initialApplications: Application[] = [
  {
    id: '99999999-9999-9999-9999-999999990001',
    job_id: '11111111-1111-1111-1111-111111110001',
    candidate_id: '66666666-6666-6666-6666-666666660001',
    reference_code: 'USAM-APP-2026-0014',
    status: 'credential_verification',
    cover_letter: '[DEMO] Excited to apply for the Resource Specialist position in Charlotte. I have 6 years experience writing IEPs and facilitating inclusive learning.',
    source: 'job_board',
    assigned_to: '00000000-0000-0000-0000-000000000002',
    notes: '[DEMO] Resume verified; scheduled for client submission preview.',
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    job: initialJobs[0],
    candidate: initialCandidates[0]
  },
  {
    id: '99999999-9999-9999-9999-999999990002',
    job_id: '11111111-1111-1111-1111-111111110002',
    candidate_id: '66666666-6666-6666-6666-666666660002',
    reference_code: 'USAM-APP-2026-0021',
    status: 'screening',
    cover_letter: '[DEMO] Licensed bilingual CCC-SLP passionate about pediatric school articulation and language development.',
    source: 'job_board',
    assigned_to: '00000000-0000-0000-0000-000000000002',
    notes: '[DEMO] Initial screening phone call scheduled.',
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    job: initialJobs[1],
    candidate: initialCandidates[1]
  }
];

// Persistent state store for mock development environment
class MockDataStore {
  jobs: Job[] = [...initialJobs];
  leads: ClientLead[] = [...initialLeads];
  staffingRequests: StaffingRequest[] = [...initialStaffingRequests];
  candidates: Candidate[] = [...initialCandidates];
  applications: Application[] = [...initialApplications];
  profiles: Profile[] = [...initialProfiles];
  contactSubmissions: any[] = [];
  consentRecords: any[] = [];
  securityAuditLogs: any[] = [];
  localCredentialHashes: Record<string, string> = {};

  saveAuditLog(entry: any): void {
    this.securityAuditLogs.unshift({
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...entry
    });
    if (this.securityAuditLogs.length > 500) {
      this.securityAuditLogs.length = 500;
    }
  }

  saveContactSubmission(data: any): any {
    const submission = {
      id: data.id || `contact-${Date.now()}`,
      name: data.name || '',
      email: data.email || '',
      phone: data.phone || '',
      industry: data.industry || 'general',
      subject: data.subject || '',
      message: data.message || '',
      privacy_consent: Boolean(data.privacy_consent),
      marketing_consent: Boolean(data.marketing_consent),
      status: 'new',
      ip_address: data.ip_address || '',
      user_agent: data.user_agent || '',
      created_at: new Date().toISOString()
    };
    this.contactSubmissions.unshift(submission);
    return submission;
  }

  saveConsentRecord(data: any): any {
    const record = {
      id: data.id || `consent-${Date.now()}`,
      email: data.email || '',
      phone: data.phone || '',
      form_type: data.form_type || 'general',
      consent_type: data.consent_type || 'privacy_terms',
      granted: data.granted !== undefined ? data.granted : true,
      consent_version: data.consent_version || '2026.1',
      ip_address: data.ip_address,
      user_agent: data.user_agent,
      created_at: new Date().toISOString()
    };
    this.consentRecords.unshift(record);
    return record;
  }

  // Jobs
  getJobs(filters?: { category?: string; state?: string; search?: string }): Job[] {
    let result = this.jobs.filter(j => j.is_active && (!j.status || j.status === 'published'));
    if (filters?.category && filters.category !== 'all') {
      result = result.filter(j => j.category === filters.category);
    }
    if (filters?.state && filters.state !== 'all') {
      const targetState = filters.state.toLowerCase();
      result = result.filter(j => j.state.toLowerCase() === targetState);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(j => 
        j.title.toLowerCase().includes(q) || 
        j.description.toLowerCase().includes(q) || 
        j.city.toLowerCase().includes(q) ||
        j.location_display.toLowerCase().includes(q)
      );
    }
    return result;
  }

  getJobBySlug(slug: string): Job | undefined {
    return this.jobs.find(j => j.slug === slug);
  }

  saveJob(job: Partial<Job>): Job {
    const existingIndex = this.jobs.findIndex(j => j.id === job.id);
    if (existingIndex >= 0) {
      this.jobs[existingIndex] = { ...this.jobs[existingIndex], ...job, updated_at: new Date().toISOString() };
      return this.jobs[existingIndex];
    } else {
      const newJob: Job = {
        id: job.id || `job-${Date.now()}`,
        title: job.title || 'Untitled Opening',
        slug: job.slug || `job-${Date.now()}`,
        industry: job.industry || 'education',
        category: job.category || 'special_education',
        employment_type: job.employment_type || 'Contract',
        state: job.state || 'NC',
        city: job.city || '',
        zip_code: job.zip_code || '',
        location_display: job.location_display || `${job.city || ''}, ${job.state || ''}`,
        contract_duration: job.contract_duration || 'Full Academic Year',
        schedule: job.schedule || 'Monday – Friday',
        shift_hours: job.shift_hours || job.schedule || '',
        salary_range_display: job.salary_range_display || '',
        credentials_summary: job.credentials_summary || '',
        description: job.description || '',
        responsibilities: job.responsibilities || [],
        requirements: job.requirements || [],
        certifications_required: job.certifications_required || [],
        benefits: job.benefits || [],
        status: job.status || (job.is_active === false ? 'closed' : 'published'),
        is_active: job.status ? job.status === 'published' : (job.is_active !== undefined ? job.is_active : true),
        is_featured: Boolean(job.is_featured),
        application_deadline: job.application_deadline,
        created_by: job.created_by,
        updated_by: job.updated_by,
        created_at: new Date().toISOString()
      };
      this.jobs.unshift(newJob);
      return newJob;
    }
  }

  deleteJob(id: string): boolean {
    const idx = this.jobs.findIndex(j => j.id === id);
    if (idx >= 0) {
      this.jobs.splice(idx, 1);
      return true;
    }
    return false;
  }

  // Leads & Staffing Requests
  createLeadAndStaffingRequest(data: {
    contact_name: string;
    job_title?: string;
    email: string;
    phone?: string;
    state?: string;
    city?: string;
    org_name: string;
    org_type?: string;
    industry?: any;
    source_page?: string;
    site_zip_code?: string;
    expected_start_date?: string;
    end_date?: string;
    hours_per_week?: string;
    hours_per_day?: string;
    contract_duration?: string;
    work_arrangement?: string;
    schedule_type?: string;
    additional_requirements?: string;
    positions?: {
      category: any;
      role_title: string;
      vacancies_needed: number;
      credentials_required?: string;
      hourly_budget?: string;
      notes?: string;
      industry?: any;
    }[];
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
  }): { lead: ClientLead; request: StaffingRequest } {
    const leadId = `lead-${Date.now()}`;
    const requestId = `req-${Date.now()}`;

    const lead: ClientLead = {
      id: leadId,
      industry: data.industry || 'education',
      contact_name: data.contact_name,
      job_title: data.job_title,
      email: data.email,
      phone: data.phone,
      state: data.state,
      city: data.city,
      org_name: data.org_name,
      org_type: data.org_type,
      status: 'new_inquiry',
      source: data.source_page || 'website_staffing_request',
      landing_page: data.source_page,
      utm_source: data.utm_source,
      utm_medium: data.utm_medium,
      utm_campaign: data.utm_campaign,
      created_at: new Date().toISOString()
    };

    const requestPositions: StaffingRequestPosition[] = (data.positions || []).map((p, idx) => ({
      id: `pos-${Date.now()}-${idx}`,
      staffing_request_id: requestId,
      industry: p.industry || data.industry || 'education',
      category: p.category,
      role_title: p.role_title,
      vacancies_needed: Number(p.vacancies_needed) || 1,
      vacancies_filled: 0,
      credentials_required: p.credentials_required,
      hourly_budget: p.hourly_budget,
      notes: p.notes
    }));

    const request: StaffingRequest = {
      id: requestId,
      lead_id: leadId,
      industry: data.industry || 'education',
      organization_name: data.org_name,
      source_page: data.source_page,
      contact_name: data.contact_name,
      email: data.email,
      phone: data.phone,
      state: data.state,
      city: data.city,
      site_zip_code: data.site_zip_code,
      expected_start_date: data.expected_start_date,
      start_date: data.expected_start_date,
      end_date: data.end_date,
      hours_per_week: data.hours_per_week,
      hours_per_day: data.hours_per_day,
      contract_duration: data.contract_duration,
      work_arrangement: data.work_arrangement,
      schedule_type: data.schedule_type,
      additional_requirements: data.additional_requirements,
      status: 'submitted',
      positions: requestPositions,
      created_at: new Date().toISOString()
    };

    this.leads.unshift(lead);
    this.staffingRequests.unshift(request);
    return { lead, request };
  }

  updateLeadStatus(leadId: string, status: any): boolean {
    const lead = this.leads.find(l => l.id === leadId);
    if (lead) {
      lead.status = status;
      lead.updated_at = new Date().toISOString();
      return true;
    }
    return false;
  }

  // Candidates & Applications
  createCandidateAndApplication(data: {
    job_id?: string;
    full_name: string;
    email: string;
    phone: string;
    current_state: string;
    preferred_work_location?: string;
    category: any;
    primary_role: string;
    years_of_experience?: string;
    highest_education?: string;
    licenses_held?: string;
    certifications_held?: string;
    availability_date?: string;
    linkedin_url?: string;
    cover_letter?: string;
    resume_file_name?: string;
    resume_file_path?: string;
  }): { candidate: Candidate; application: Application } {
    let candidate = this.candidates.find(c => c.email.toLowerCase() === data.email.toLowerCase());
    const candidateId = candidate ? candidate.id : `cand-${Date.now()}`;

    if (!candidate) {
      candidate = {
        id: candidateId,
        full_name: data.full_name,
        email: data.email,
        phone: data.phone,
        current_state: data.current_state,
        preferred_work_location: data.preferred_work_location,
        category: data.category,
        primary_role: data.primary_role,
        years_of_experience: data.years_of_experience,
        highest_education: data.highest_education,
        licenses_held: data.licenses_held,
        certifications_held: data.certifications_held,
        availability_date: data.availability_date,
        linkedin_url: data.linkedin_url,
        status: 'new_application',
        created_at: new Date().toISOString(),
        documents: []
      };
      this.candidates.unshift(candidate);
    }

    if (data.resume_file_name && candidate.documents) {
      candidate.documents.push({
        id: `doc-${Date.now()}`,
        candidate_id: candidateId,
        document_type: 'resume',
        file_name: data.resume_file_name,
        file_path: data.resume_file_path || `resumes/${data.resume_file_name}`,
        uploaded_by_candidate: true,
        created_at: new Date().toISOString()
      });
    }

    const refNum = Math.floor(1000 + Math.random() * 9000);
    const referenceCode = `USAM-${new Date().getFullYear()}-${refNum}`;

    const matchingJob = data.job_id ? this.jobs.find(j => j.id === data.job_id) : undefined;

    const application: Application = {
      id: `app-${Date.now()}`,
      job_id: data.job_id,
      candidate_id: candidateId,
      reference_code: referenceCode,
      status: 'submitted',
      cover_letter: data.cover_letter,
      source: 'website_application',
      created_at: new Date().toISOString(),
      job: matchingJob,
      candidate: candidate
    };

    this.applications.unshift(application);
    return { candidate, application };
  }

  updateApplicationStatus(applicationId: string, status: any): boolean {
    const app = this.applications.find(a => a.id === applicationId);
    if (app) {
      app.status = status;
      app.updated_at = new Date().toISOString();
      return true;
    }
    return false;
  }
}

// Global Singleton Store Instance
const globalStore = new MockDataStore();
export const mockDataStore = globalStore;

// Public Query Helpers (with automatic fallback to mock store)
export async function fetchPublishedJobs(filters?: { category?: string; state?: string; search?: string }): Promise<Job[]> {
  if (isLiveSupabaseConfigured && supabase) {
    try {
      let query = supabase.from('jobs').select('*').eq('is_active', true).order('created_at', { ascending: false });
      if (filters?.category && filters.category !== 'all') {
        query = query.eq('category', filters.category);
      }
      if (filters?.state && filters.state !== 'all') {
        query = query.ilike('state', filters.state);
      }
      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%,city.ilike.%${filters.search}%`);
      }
      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data as Job[];
      }
    } catch (e) {
      console.warn('[Supabase] Falling back to mock store for fetchPublishedJobs:', e);
    }
  }
  return mockDataStore.getJobs(filters);
}

export async function fetchJobBySlug(slug: string): Promise<Job | null> {
  if (isLiveSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.from('jobs').select('*').eq('slug', slug).single();
      if (!error && data) {
        return data as Job;
      }
    } catch (e) {
      console.warn('[Supabase] Falling back to mock store for fetchJobBySlug:', e);
    }
  }
  return mockDataStore.getJobBySlug(slug) || null;
}
