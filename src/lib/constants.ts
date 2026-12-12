import type { ProfessionalCategory } from '@/types';

export const SITE_METADATA = {
  name: 'USAMont',
  legalName: 'USAMont Talent & Workforce Solutions',
  tagline: 'TALENT & WORKFORCE SOLUTIONS',
  subtitle: 'USAMont delivers talent and workforce solutions across education, healthcare, and light industrial industries, connecting organizations with verified, dependable professionals nationwide.',
  domain: 'https://usamont.com',
  primaryEmail: 'info@usamont.com',
  staffingEmail: 'info@usamont.com',
  careersEmail: 'info@usamont.com',
  educationEmail: 'info@usamont.com',
  healthcareEmail: 'info@usamont.com',
  industrialEmail: 'info@usamont.com',
  linkedinUrl: 'https://www.linkedin.com/company/usamont',
  hours: 'Monday – Friday, 8:00 AM – 5:00 PM EST',
  address: {
    street: '3306 S FRY RD APT 1013',
    city: 'KATY',
    state: 'TX',
    zip: '77450',
    full: '3306 S FRY RD APT 1013, KATY, TX 77450',
    country: 'US'
  },
  companyStatusNotice: 'USAMont is an American talent and workforce solutions company. State operational coverage and professional licensing verifications are coordinated specifically per client engagement.',
};

export interface IndustryDetail {
  id: 'education' | 'healthcare' | 'light_industrial';
  title: string;
  tagline: string;
  path: string;
  heroHeadline: string;
  badge?: string;
  overview: string;
  color: string;
  divisions?: { title: string; path: string; desc: string }[];
}

export const INDUSTRIES: Record<string, IndustryDetail> = {
  education: {
    id: 'education',
    title: 'Education Staffing',
    tagline: 'K–12 Academic & Clinical Specialists',
    path: '/education-staffing/',
    heroHeadline: 'Certified Educators and Clinical Specialists for US Schools',
    overview: 'Partnering with public school districts, charter networks, and intermediate units to connect classrooms with certified special educators, licensed pediatric therapists, and classroom paraprofessionals.',
    color: '#012150',
    divisions: [
      { title: 'Special Education Staffing', path: '/education-staffing/special-education-staffing/', desc: 'Certified SPED Teachers (mild/mod & severe) and RSP specialists' },
      { title: 'School-Based Therapy', path: '/education-staffing/therapy-staffing/', desc: 'Licensed CCC-SLPs, CF-SLPs, OTs, and Physical Therapists' },
      { title: 'Behavioral & Mental Health', path: '/education-staffing/behavioral-staffing/', desc: 'Board Certified Behavior Analysts (BCBA) and RBTs' },
      { title: 'School Psychology', path: '/education-staffing/school-psychology-staffing/', desc: 'Psychoeducational evaluations, triennials, and crisis support' },
      { title: 'Classroom Support', path: '/education-staffing/classroom-support-staffing/', desc: 'Vetted 1:1 paraprofessionals and instructional aides' },
      { title: 'General Teacher Staffing', path: '/education-staffing/teacher-staffing/', desc: 'STEM, humanities, and elementary classroom faculty' }
    ]
  },
  healthcare: {
    id: 'healthcare',
    title: 'Healthcare Staffing',
    tagline: 'Nursing & Allied Health Workforce',
    path: '/healthcare-staffing/',
    heroHeadline: 'Verified Nursing and Allied Health Professionals for Patient Care',
    overview: 'Delivering verified, board-certified clinicians to acute care hospitals, outpatient surgical centers, rehabilitation clinics, and healthcare networks nationwide.',
    color: '#BC0605',
    divisions: [
      { title: 'Nursing Staffing Overview', path: '/healthcare-staffing/nursing-staffing/', desc: 'Dedicated nursing division covering APRNs, RNs, LPNs, CNAs, and specialty hospital units' },
      { title: 'Allied Health Staffing Overview', path: '/healthcare-staffing/allied-health-staffing/', desc: 'Comprehensive therapy, diagnostic imaging, laboratory, and clinical support specialists' }
    ]
  },
  light_industrial: {
    id: 'light_industrial',
    title: 'Light Industrial Staffing',
    tagline: 'Warehouse, Production & Logistics Workforce',
    path: '/light-industrial-staffing/',
    heroHeadline: 'Reliable, Safety-Trained Talent for Supply Chains and Production',
    badge: 'Operational Workforce',
    overview: 'Supplying dependable shift workforce for modern fulfillment centers, manufacturing plants, assembly lines, and freight distribution terminals.',
    color: '#012150',
    divisions: [
      { title: 'Warehouse Staffing', path: '/light-industrial-staffing/warehouse-staffing/', desc: 'Certified forklift drivers, material handlers, and order pickers' },
      { title: 'Manufacturing Staffing', path: '/light-industrial-staffing/manufacturing-staffing/', desc: 'Machine operators, assembly workers, and industrial mechanics' },
      { title: 'Production Staffing', path: '/light-industrial-staffing/production-staffing/', desc: 'Conveyor line tenders, packaging specialists, and QC inspectors' },
      { title: 'Logistics & Distribution', path: '/light-industrial-staffing/logistics-staffing/', desc: 'Shipping/receiving clerks, dispatchers, and freight handlers' }
    ]
  }
};

export interface CategoryDetail {
  id: ProfessionalCategory;
  name: string;
  slug: string;
  path: string;
  shortDesc: string;
  heroHeadline: string;
  badge?: string;
  overview: string;
  roles: string[];
  challengesSolved: string[];
  qualificationsChecked: string[];
  faqItems: { q: string; a: string }[];
}

export const PROFESSIONAL_CATEGORIES: Record<ProfessionalCategory, CategoryDetail> = {
  special_education: {
    id: 'special_education',
    name: 'Special Education & Teaching',
    slug: 'special-education-staffing',
    path: '/education-staffing/special-education-staffing/',
    shortDesc: 'Certified special education teachers and intervention specialists for mild/moderate and severe caseloads.',
    heroHeadline: 'Dedicated Special Education Teachers for Modern Classrooms',
    overview: 'Bridging classroom vacancies with certified special educators who bring IEP expertise, differentiated instructional capability, and genuine commitment to diverse student learning needs.',
    roles: [
      'Special Education Teachers (K–12)',
      'Intervention Specialists',
      'Early Childhood Special Education Teachers',
      'Resource Specialist Program (RSP) Teachers',
      'Self-Contained Classroom Teachers',
      'Inclusion & Learning Support Specialists'
    ],
    challengesSolved: [
      'Critical mid-year special educator vacancies leaving student IEPs out of compliance',
      'High caseload compression placing excessive burdens on existing faculty',
      'Difficulty sourcing educators with specific state-mandated cross-categorical endorsements',
      'Discontinuity in student learning trajectories due to recurring substitute coverage'
    ],
    qualificationsChecked: [
      'State-specific Special Education Teaching License / Endorsement',
      'Demonstrated expertise in IEP development and compliant progress monitoring',
      'Comprehensive federal & state criminal background checks and fingerprinting',
      'Verification of accredited Bachelor\'s or Master\'s degree in Special Education'
    ],
    faqItems: [
      {
        q: 'What credentials do USAMont special education candidates hold?',
        a: 'Every educator presented holds or is directly eligible for state-approved teaching certification in special education, with qualifications verified against state education agency registries.'
      },
      {
        q: 'Can USAMont provide teachers for self-contained and autism-specific classrooms?',
        a: 'Yes. We recruit educators experienced in specialized self-contained environments, including specialized autism support, emotional/behavioral classrooms, and severe-and-profound caseloads.'
      },
      {
        q: 'How fast can a school district review candidate profiles?',
        a: 'Following intake of your district\'s caseload specifications and credential requirements, our recruitment team begins presenting qualified candidates for administrative review typically within 3 to 7 business days.'
      }
    ]
  },
  therapy: {
    id: 'therapy',
    name: 'School-Based Therapy',
    slug: 'therapy-staffing',
    path: '/education-staffing/therapy-staffing/',
    shortDesc: 'Licensed Speech-Language Pathologists, Occupational Therapists, and Physical Therapists.',
    heroHeadline: 'Clinical Excellence in School-Based Therapy Solutions',
    overview: 'Connecting school districts with licensed SLPs, OTs, and PTs dedicated to helping students develop vital communication, motor, and functional life skills in least restrictive environments.',
    roles: [
      'Speech-Language Pathologists (CCC-SLP & CF-SLP)',
      'Speech-Language Pathology Assistants (SLPA)',
      'Occupational Therapists (OTR/L)',
      'Certified Occupational Therapy Assistants (COTA)',
      'Physical Therapists (PT)',
      'Physical Therapist Assistants (PTA)'
    ],
    challengesSolved: [
      'Severe shortages of licensed clinical therapists willing to work in school settings',
      'Backlogged initial and triennial evaluation mandates risking district compliance',
      'Complex coordination requirements across multiple campus itinerant schedules',
      'High turnover in itinerant therapy personnel causing student regression'
    ],
    qualificationsChecked: [
      'State Board Clinical Professional License (Speech, OT, PT)',
      'National Board Certification (ASHA CCC, NBCOT, FSBPT)',
      'State Department of Education Pupil Services / Clinical Authorization',
      'Direct experience delivering school-based functional and IEP-driven therapy'
    ],
    faqItems: [
      {
        q: 'Do you offer both full-time and part-time itinerant therapy coverage?',
        a: 'Yes. We coordinate therapists based on your specific caseload hours—whether you require full-time on-campus presence or fractional itinerant support across several elementary or secondary sites.'
      },
      {
        q: 'Are your therapists experienced with IEP software and Medicaid billing documentation?',
        a: 'Our clinical candidates are evaluated on familiarity with school IEP platforms and district Medicaid reimbursement logging standards.'
      },
      {
        q: 'Can Clinical Fellows (CF-SLPs) be placed with district supervisory support?',
        a: 'When districts welcome Clinical Fellows, we coordinate with ASHA CCC supervisors to ensure compliant, high-quality clinical mentorship.'
      }
    ]
  },
  behavioral: {
    id: 'behavioral',
    name: 'Behavioral & Mental Health Support',
    slug: 'behavioral-staffing',
    path: '/education-staffing/behavioral-staffing/',
    shortDesc: 'Board-Certified Behavior Analysts, Registered Behavior Technicians, and school counselors.',
    heroHeadline: 'Proactive Behavioral and Mental Health Workforce Support',
    overview: 'Empowering school communities with certified behavior analysts and mental health professionals who build positive behavior support systems and cultivate safe, supportive school cultures.',
    roles: [
      'Board-Certified Behavior Analysts (BCBA)',
      'Registered Behavior Technicians (RBT)',
      'Behavior Intervention Specialists',
      'School Social Workers (LCSW / LSW)',
      'Licensed Professional Counselors (LPC)',
      'Crisis De-escalation Coordinators'
    ],
    challengesSolved: [
      'Increasing frequency of acute behavioral incidents disrupting instructional continuity',
      'Bottlenecks in conducting mandated Functional Behavior Assessments (FBAs)',
      'Need for structured implementation of Positive Behavioral Interventions and Supports (PBIS)',
      'Compassion fatigue and safety concerns among general educators lacking behavioral coaching'
    ],
    qualificationsChecked: [
      'Current BACB Board Certification in good standing (BCBA / RBT)',
      'State licensure in Social Work, Counseling, or Behavior Analysis where mandated',
      'Crisis prevention and de-escalation training (e.g. CPI, QBS, or equivalent)',
      'Comprehensive background screening and child abuse clearance'
    ],
    faqItems: [
      {
        q: 'Can your BCBAs provide supervision for district-employed RBTs?',
        a: 'Yes, our certified BCBAs can include RBT supervision, competency assessments, and FBA authoring as core components of their contract scope.'
      },
      {
        q: 'How do behavioral professionals collaborate with existing classroom teachers?',
        a: 'They conduct ecological classroom assessments, draft actionable Behavior Intervention Plans (BIPs), model positive reinforcement techniques, and provide direct feedback to classroom staff.'
      }
    ]
  },
  school_psychology: {
    id: 'school_psychology',
    name: 'School Psychology Staffing',
    slug: 'school-psychology-staffing',
    path: '/education-staffing/school-psychology-staffing/',
    shortDesc: 'Evaluators and psychologists conducting psychoeducational assessments and triennial reviews.',
    heroHeadline: 'Diagnostic Precision and Student Mental Health Advocacy',
    overview: 'Supplying school psychologists who manage evaluation caseloads, interpret complex cognitive profiles, and partner with multidisciplinary IEP teams to guide appropriate educational placement.',
    roles: [
      'School Psychologists (Ed.S. / Psy.D. / Ph.D.)',
      'Psychoeducational Assessment Specialists',
      'Bilingual School Psychologists',
      'Intervention Assistance Team (IAT) Consultants',
      'Crisis Support & Mental Health Evaluators'
    ],
    challengesSolved: [
      'Overwhelming evaluation backlogs risking missed 60-day IDEA assessment deadlines',
      'Shortage of certified school psychologists willing to accept on-site district assignments',
      'Need for specialized diagnostic assessments for neurodiverse or bilingual students',
      'Balancing high-volume psychometric testing with proactive student mental health interventions'
    ],
    qualificationsChecked: [
      'State Department of Education School Psychologist Credential / Pupil Personnel Services',
      'Master\'s, Specialist (Ed.S.), or Doctoral degree from an accredited NASP-approved program',
      'National Certified School Psychologist (NCSP) credential preferred',
      'Fingerprint and federal background clearance'
    ],
    faqItems: [
      {
        q: 'Can school psychologists be contracted specifically for assessment backlogs?',
        a: 'Yes. We provide flexible contract structures focused specifically on psychoeducational evaluation surges and triennial assessment catch-up.'
      },
      {
        q: 'Do your psychologists bring their own testing materials and software protocols?',
        a: 'We clarify assessment kit and test protocol provisions during the initial district requirement intake to ensure smooth onboarding.'
      }
    ]
  },
  classroom_support: {
    id: 'classroom_support',
    name: 'Classroom & Student Support',
    slug: 'classroom-support-staffing',
    path: '/education-staffing/classroom-support-staffing/',
    shortDesc: 'Vetted paraprofessionals, instructional aides, and one-on-one student support specialists.',
    heroHeadline: 'Reliable Classroom Aides and Student Support Professionals',
    overview: 'Deploying patient, dependable paraprofessionals and instructional aides who assist teachers, provide essential 1-on-1 student support, and maintain an orderly, encouraging classroom environment.',
    roles: [
      'Special Education Paraprofessionals',
      'One-on-One Student Support Aides',
      'Instructional Aides (Math & Reading)',
      'Early Childhood Classroom Assistants',
      'Bilingual Instructional Aides',
      'Mobility & Personal Care Assistants'
    ],
    challengesSolved: [
      'Chronic daily absenteeism and high turnover among classroom support staff',
      'Unfulfilled 1:1 aide requirements stipulated in binding student IEP mandates',
      'Teacher burnout caused by lack of dedicated classroom instructional assistance',
      'Difficulty onboarding reliable support staff with verified background clearances'
    ],
    qualificationsChecked: [
      'State Paraprofessional Certification or passing score on Praxis ParaPro Assessment',
      'Associate\'s degree or verified minimum 48 college credit hours where mandated',
      'CPR, First Aid, and standard student safety clearances',
      'Verified reference checks demonstrating reliability and empathy in educational settings'
    ],
    faqItems: [
      {
        q: 'How does USAMont ensure paraprofessional reliability?',
        a: 'We conduct multi-step candidate screenings, reference evaluations, and orientation discussions setting clear expectations regarding school attendance and professionalism.'
      },
      {
        q: 'Can multiple aides be requested for an entire school building or cluster?',
        a: 'Yes, our staffing request portal is structured to facilitate bulk cohort requests for 5, 10, or more paraprofessionals across multiple grade bands.'
      }
    ]
  }
};

export const US_STATES = [
  { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' }, { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' }, { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' }, { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' }, { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' }, { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' }, { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' }, { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' }, { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' }, { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' }, { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' }, { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' }, { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' }, { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' }, { code: 'SC', name: 'South Carolina' }, { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' }, { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' }, { code: 'VA', name: 'Virginia' }, { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' }, { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' }
];

export const ORGANIZATION_TYPES = [
  { value: 'public_district', label: 'Public School District' },
  { value: 'charter_school', label: 'Charter School / Network' },
  { value: 'private_school', label: 'Independent / Private School' },
  { value: 'educational_org', label: 'Educational Service Agency / Non-Profit' }
];

export const CONTRACT_DURATIONS = [
  'Full Academic Year (10 Months)',
  'Fall Semester',
  'Spring Semester',
  'Short-Term / Medical Leave Coverage (6–12 Weeks)',
  'Extended School Year (ESY / Summer)',
  'Immediate / Open-Ended Need'
];

export const WORK_ARRANGEMENTS = [
  'On-site Campus Placement',
  'Hybrid (On-site + Remote Casework)',
  'Telepractice (Therapy / Assessment)'
];
