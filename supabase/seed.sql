-- ==============================================================================
-- USAMONT DEMO SEED DATA (FOR LOCAL DEVELOPMENT & TESTING ONLY)
-- Note: All records are strictly for interface testing and clearly labeled [DEMO].
-- DO NOT RUN ON PRODUCTION WITHOUT CLEARING.
-- ==============================================================================

-- 1. Demo Staff Profiles
INSERT INTO public.profiles (id, full_name, email, role, phone, is_active)
VALUES
    ('00000000-0000-0000-0000-000000000001', '[DEMO] Admin User', 'admin@usamont.com', 'super_admin', '(800) 555-0100', true),
    ('00000000-0000-0000-0000-000000000002', '[DEMO] Sarah Miller (Lead Recruiter)', 'sarah.m@usamont.com', 'recruitment_manager', '(800) 555-0101', true),
    ('00000000-0000-0000-0000-000000000003', '[DEMO] David Vance (Account Executive)', 'david.v@usamont.com', 'sales', '(800) 555-0102', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Demo Sample Jobs (Realistic US school-based contract positions)
INSERT INTO public.jobs (
    id, title, slug, category, employment_type, state, city, location_display,
    contract_duration, schedule, salary_range_display, description,
    responsibilities, requirements, certifications_required, benefits,
    is_active, is_featured, application_deadline
)
VALUES
(
    '11111111-1111-1111-1111-111111110001',
    'Special Education Teacher (Resource Specialist / RSP)',
    'special-education-teacher-resource-charlotte-nc',
    'special_education',
    'Contract',
    'NC',
    'Charlotte',
    'Charlotte, NC (School-Based)',
    'Full Academic Year (2026–2027)',
    'Monday – Friday, 37.5 hours/week',
    '$44 – $54 / hour (W2 Contract)',
    'Contract opportunity supporting mild-to-moderate K-8 students across resource pull-out and push-in instructional models. In this role, you will collaborate with general education faculty and school multidisciplinary teams to design and implement Individualized Education Programs (IEPs).',
    ARRAY[
        'Develop, write, and monitor compliance for student IEP goals and progress metrics',
        'Provide specialized academic instruction in small groups and co-teaching environments',
        'Administer formal academic assessments and contribute to initial triennial evaluations',
        'Facilitate annual IEP meetings with parents, district specialists, and administration',
        'Direct and supervise assigned classroom paraprofessionals and instructional aides'
    ],
    ARRAY[
        'Bachelor''s or Master''s degree in Special Education or related education field',
        'Valid North Carolina Exceptional Children / Special Education General Curriculum teaching license (or verified reciprocity eligibility)',
        'Demonstrated experience with IEP writing software (e.g. ECATS) and compliance guidelines',
        'Satisfactory completion of comprehensive federal & state criminal background checks'
    ],
    ARRAY['North Carolina Teaching License (General Curriculum SPED)'],
    ARRAY['Weekly direct deposit payroll', 'Dedicated clinical supervisor support', 'Professional liability coverage', 'Continuing education stipend'],
    true,
    true,
    '2026-08-15'
),
(
    '11111111-1111-1111-1111-111111110002',
    'Speech-Language Pathologist (CCC-SLP)',
    'speech-language-pathologist-phoenix-az',
    'therapy',
    'Contract',
    'AZ',
    'Phoenix',
    'Phoenix, AZ (On-Site District Assignment)',
    'Academic Year 2026–2027',
    'Monday – Friday, 35 hours/week',
    '$52 – $62 / hour (W2 Contract)',
    'Immediate contract position for a licensed Speech-Language Pathologist providing comprehensive diagnostic and therapeutic speech-language services for elementary and middle school students.',
    ARRAY[
        'Conduct speech, language, and pragmatic communication evaluations for students referred for special education',
        'Formulate measurable IEP goals and implement evidence-based articulation and language therapies',
        'Collaborate with teachers and parents to support communicative competence in classroom routines',
        'Maintain timely clinical documentation and Medicaid billing logs compliant with state standards'
    ],
    ARRAY[
        'Master''s degree in Speech-Language Pathology or Communication Sciences and Disorders',
        'Active Arizona Department of Health Services Speech-Language Pathologist License',
        'Arizona Department of Education SLP Certificate & IVP Fingerprint Clearance Card',
        'Certificate of Clinical Competence (ASHA CCC-SLP) preferred; strong CF candidates considered'
    ],
    ARRAY['ASHA CCC-SLP', 'Arizona State SLP License', 'Arizona IVP Fingerprint Card'],
    ARRAY['Competitive hourly W2 pay', 'Comprehensive materials and testing kit allowance', 'Clinical mentor pairing', 'Weekly payroll'],
    true,
    true,
    '2026-08-01'
),
(
    '11111111-1111-1111-1111-111111110003',
    'Occupational Therapist (School-Based)',
    'occupational-therapist-dallas-tx',
    'therapy',
    'Contract',
    'TX',
    'Dallas',
    'Dallas, TX (Multi-Campus District Itinerant)',
    'Full School Year',
    'Monday – Friday, 37.5 hours/week',
    '$48 – $58 / hour (W2 Contract)',
    'Seeking an experienced school-based Occupational Therapist to provide evaluation and intervention services targeting fine motor, visual motor integration, sensory regulation, and self-care accessibility in the educational environment.',
    ARRAY[
        'Perform functional school-based OT assessments and write objective evaluation reports',
        'Provide direct and consultative occupational therapy services outlined in student IEPs and 504 plans',
        'Recommend and fabricate assistive adaptations and sensory accommodation strategies for classrooms',
        'Supervise Certified Occupational Therapy Assistants (COTAs) as assigned by district leadership'
    ],
    ARRAY[
        'Master''s or Doctorate in Occupational Therapy from an ACOTE-accredited institution',
        'Current Texas Board of Occupational Therapy Examiners (TBOTE) license',
        'National Board for Certification in Occupational Therapy (NBCOT) registration',
        'Prior experience in pediatric or school district environments preferred'
    ],
    ARRAY['Texas TBOTE License', 'NBCOT Certification'],
    ARRAY['Travel/itinerant mileage reimbursement', 'Weekly direct deposit', 'Clinical consultation support'],
    true,
    false,
    '2026-09-01'
),
(
    '11111111-1111-1111-1111-111111110004',
    'Board-Certified Behavior Analyst (BCBA)',
    'board-certified-behavior-analyst-atlanta-ga',
    'behavioral',
    'Contract',
    'GA',
    'Atlanta',
    'Metro Atlanta, GA (District Support)',
    'Semester / Full Year Option',
    'Monday – Friday, 40 hours/week',
    '$55 – $68 / hour (W2 Contract)',
    'Dynamic opportunity for a certified BCBA to conduct Functional Behavior Assessments (FBAs), author Behavior Intervention Plans (BIPs), and mentor classroom paraprofessionals across specialized autism and emotional support programs.',
    ARRAY[
        'Conduct Functional Behavior Assessments (FBAs) and structured behavioral observations',
        'Design individualized, positive behavior intervention plans (BIPs) compliant with state IDEA guidelines',
        'Train teachers, special education staff, and registered behavior technicians in de-escalation protocols',
        'Analyze behavioral data to evaluate intervention efficacy and adjust strategies periodically'
    ],
    ARRAY[
        'Master''s degree in Applied Behavior Analysis, Psychology, or Special Education',
        'Current certification in good standing with the Behavior Analyst Certification Board (BACB)',
        'Demonstrated background working in educational settings and multidisciplinary teams',
        'Strong interpersonal communication and clinical documentation skills'
    ],
    ARRAY['BACB Board Certified Behavior Analyst (BCBA)'],
    ARRAY['Continuing education stipend', 'Dedicated administrative coordinator', 'Weekly direct deposit'],
    true,
    true,
    '2026-08-20'
),
(
    '11111111-1111-1111-1111-111111110005',
    'School Psychologist (Psychoeducational Evaluator)',
    'school-psychologist-columbus-oh',
    'school_psychology',
    'Contract',
    'OH',
    'Columbus',
    'Columbus, OH (District Assignment)',
    'Full Academic Year',
    'Monday – Friday, 35 hours/week',
    '$50 – $64 / hour (W2 Contract)',
    'Dedicated school psychologist needed to execute comprehensive psychoeducational assessments, determine special education eligibility, and consult with intervention assistance teams.',
    ARRAY[
        'Administer cognitive, academic, and behavioral evaluation batteries (WISC-V, Woodcock-Johnson, BASC-3)',
        'Synthesize assessment results into comprehensive Evaluation Team Reports (ETR)',
        'Present diagnostic findings and interpret psychological evaluations at parent conferences',
        'Provide crisis intervention guidance and short-term mental health counseling as needed'
    ],
    ARRAY[
        'Specialist (Ed.S.) or Doctoral degree in School Psychology from an NASP-approved program',
        'Valid Ohio Department of Education Pupil Personnel License (School Psychologist)',
        'Proficiency in standard psychometric testing batteries and special education law',
        'Clean background check and fingerprint clearance'
    ],
    ARRAY['Ohio ODE School Psychologist License', 'NCSP preferred'],
    ARRAY['Evaluation materials provided', 'Weekly direct deposit', 'Flexible schedule options'],
    true,
    false,
    '2026-08-30'
),
(
    '11111111-1111-1111-1111-111111110006',
    'Special Education Paraprofessional / Instructional Aide',
    'special-education-paraprofessional-denver-co',
    'classroom_support',
    'Contract',
    'CO',
    'Denver',
    'Denver, CO (Elementary School)',
    'Academic Year 2026–2027',
    'Monday – Friday, 32.5 hours/week',
    '$22 – $27 / hour (W2 Contract)',
    'Rewarding school-based position providing 1-on-1 and small group instructional and behavioral support for students with autism and developmental disabilities under teacher supervision.',
    ARRAY[
        'Assist lead special education teacher in executing small group instruction and guided learning',
        'Support student self-regulation, transitions between classrooms, and inclusion activities',
        'Record daily objective behavioral tracking data as directed by the case manager',
        'Assist with personal care, mobility, and safety supervision during lunch, recess, and arrivals'
    ],
    ARRAY[
        'High School Diploma required; Associate''s Degree or 48+ college semester credits preferred',
        'State Paraprofessional Certification / Praxis ParaPro test passing score',
        'Patience, strong communication, and dedication to supporting neurodivergent learners',
        'CPR and First Aid certification (or willingness to obtain before start date)'
    ],
    ARRAY['State Paraprofessional Credential or ParaPro Passing Score', 'CPR/First Aid'],
    ARRAY['Consistent school calendar hours', 'Weekly pay', 'Supportive school leadership team'],
    true,
    true,
    '2026-08-10'
)
ON CONFLICT (slug) DO NOTHING;

-- 3. Demo Organizations & Leads (Clearly labeled [DEMO])
INSERT INTO public.organizations (id, name, organization_type, state, city, primary_contact_name, primary_contact_email)
VALUES
    ('22222222-2222-2222-2222-222222220001', '[DEMO] Oakridge Consolidated School District', 'public_district', 'NC', 'Raleigh', 'Dr. Evelyn Carter', 'ecarter@demo-oakridge.k12.nc.us'),
    ('22222222-2222-2222-2222-222222220002', '[DEMO] Horizon Science Academy Charter Network', 'charter_school', 'OH', 'Columbus', 'Marcus Brody', 'mbrody@demo-horizonschools.org')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.client_leads (
    id, organization_id, contact_name, job_title, email, phone, state, city, org_name, org_type,
    status, assigned_to, source, notes
)
VALUES
(
    '33333333-3333-3333-3333-333333330001',
    '22222222-2222-2222-2222-222222220001',
    'Dr. Evelyn Carter',
    'Director of Exceptional Children',
    'ecarter@demo-oakridge.k12.nc.us',
    '(919) 555-0144',
    'NC',
    'Raleigh',
    '[DEMO] Oakridge Consolidated School District',
    'public_district',
    'qualified_lead',
    '00000000-0000-0000-0000-000000000003',
    'website_staffing_request',
    '[DEMO] Expressed urgent need for 2 SPED teachers and 1 SLP starting in August.'
),
(
    '33333333-3333-3333-3333-333333330002',
    '22222222-2222-2222-2222-222222220002',
    'Marcus Brody',
    'Director of Human Resources',
    'mbrody@demo-horizonschools.org',
    '(614) 555-0188',
    'OH',
    'Columbus',
    '[DEMO] Horizon Science Academy Charter Network',
    'charter_school',
    'meeting_scheduled',
    '00000000-0000-0000-0000-000000000003',
    'website_staffing_request',
    '[DEMO] Introductory video call scheduled for Friday at 10:00 AM EST.'
)
ON CONFLICT (id) DO NOTHING;

-- 4. Demo Staffing Request and Positions
INSERT INTO public.staffing_requests (
    id, lead_id, organization_id, contact_name, email, phone, state, city,
    expected_start_date, contract_duration, work_arrangement, schedule_type,
    additional_requirements, status, assigned_to
)
VALUES
(
    '44444444-4444-4444-4444-444444440001',
    '33333333-3333-3333-3333-333333330001',
    '22222222-2222-2222-2222-222222220001',
    'Dr. Evelyn Carter',
    'ecarter@demo-oakridge.k12.nc.us',
    '(919) 555-0144',
    'NC',
    'Raleigh',
    '2026-08-15',
    'Full Academic Year (2026–2027)',
    'On-site',
    'Full-time',
    '[DEMO] Candidates must possess North Carolina General Curriculum credentials before August 1st orientation.',
    'sourcing',
    '00000000-0000-0000-0000-000000000002'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.staffing_request_positions (
    id, staffing_request_id, category, role_title, vacancies_needed, vacancies_filled, notes
)
VALUES
    ('55555555-5555-5555-5555-555555550001', '44444444-4444-4444-4444-444444440001', 'special_education', 'Special Education Teacher (Resource)', 2, 0, '[DEMO] Elementary & Middle School caseloads'),
    ('55555555-5555-5555-5555-555555550002', '44444444-4444-4444-4444-444444440001', 'therapy', 'Speech-Language Pathologist (CCC-SLP)', 1, 0, '[DEMO] Itinerant across two elementary schools')
ON CONFLICT (id) DO NOTHING;
