import React, { useState, useEffect } from 'react';
import { 
  Building2, Users, Calendar, ShieldCheck, ArrowRight, ArrowLeft, 
  Plus, Trash2, CheckCircle2, AlertCircle, Loader2, Stethoscope, Factory, GraduationCap,
  Clock, DollarSign, Award, MapPin
} from 'lucide-react';
import { US_STATES } from '@/lib/constants';
import type { Industry } from '@/types';
import SecurityVerification from '@/components/forms/SecurityVerification';
import ConsentCheckboxes from '@/components/forms/ConsentCheckboxes';
import { submitWeb3FormsClient } from '@/lib/web3forms-client';

interface PositionRow {
  category: string;
  role_title: string;
  vacancies_needed: number;
  credentials_required: string;
  hourly_budget: string;
  notes: string;
}

const INDUSTRY_CONFIG = {
  education: {
    label: 'Education Staffing',
    tagline: 'K–12 Districts, Charters & Co-ops',
    icon: GraduationCap,
    defaultOrgType: 'public_district',
    defaultHoursWeek: '37.5 Hours / Week',
    defaultHoursDay: '7.5 Hours / Day',
    defaultDuration: 'Full Academic Year (10 Months)',
    credentialPlaceholder: 'e.g. State Educator License (PEL / LBS1), ASHA CCC-SLP, State OT/PT License, BCBA, Paraprofessional License',
    defaultCredential: 'State Educator Certification / Licensure',
    budgetPlaceholder: 'e.g. $65 – $85 / hour (Target Bill Rate)',
    orgTypes: [
      { value: 'public_district', label: 'Public School District' },
      { value: 'charter_school', label: 'Public Charter School Network' },
      { value: 'private_school', label: 'Private / Independent School' },
      { value: 'educational_org', label: 'Intermediate Unit / Cooperative Agency' }
    ],
    defaultRoles: [
      'Special Education Teacher (Resource / Inclusion)',
      'Special Education Teacher (Self-Contained / Autism)',
      'Speech-Language Pathologist (CCC-SLP)',
      'Occupational Therapist (School-Based OTR/L)',
      'Physical Therapist (School-Based PT)',
      'Board Certified Behavior Analyst (BCBA)',
      'Registered Behavior Technician (RBT)',
      'School Psychologist',
      'Paraprofessional / Special Education Aide',
      'General Education Classroom Teacher'
    ]
  },
  healthcare: {
    label: 'Healthcare Staffing',
    tagline: 'Hospitals, Clinics & Surgical Centers',
    icon: Stethoscope,
    defaultOrgType: 'hospital',
    defaultHoursWeek: '36.0 Hours / Week (3x12 Shifts)',
    defaultHoursDay: '12.0 Hours / Shift',
    defaultDuration: '13-Week Contract Block',
    credentialPlaceholder: 'e.g. Active State RN License / Compact Multistate, BLS/ACLS, ARRT, NBCOT, State Board Certification',
    defaultCredential: 'State Professional License & BLS/ACLS',
    budgetPlaceholder: 'e.g. $75 – $95 / hour (Target Bill Rate)',
    orgTypes: [
      { value: 'hospital', label: 'Acute Care Hospital / Health System' },
      { value: 'ambulatory_surgery', label: 'Ambulatory Surgery Center (ASC)' },
      { value: 'skilled_nursing', label: 'Skilled Nursing / Post-Acute Facility' },
      { value: 'outpatient_clinic', label: 'Outpatient Specialty Medical Clinic' },
      { value: 'home_health', label: 'Home Health / Hospice Agency' }
    ],
    defaultRoles: [
      'Registered Nurse (RN) — Medical/Surgical',
      'Registered Nurse (RN) — Intensive Care (ICU)',
      'Operating Room & Surgical Nurse (OR RN)',
      'Nurse Practitioner (NP / APRN)',
      'Licensed Practical Nurse (LPN / LVN)',
      'Certified Nursing Assistant (CNA)',
      'Physical Therapist (PT / DPT)',
      'Occupational Therapist (OT / OTR/L)',
      'Speech-Language Pathologist (Medical CCC-SLP)',
      'Respiratory Therapist (RRT)',
      'Radiologic Technologist (Radiology Tech / RT)',
      'Medical Laboratory Technician (MLT / MLS)',
      'Certified Surgical Technologist (CST)',
      'Certified Medical Assistant (CMA / RMA)'
    ]
  },
  light_industrial: {
    label: 'Light Industrial Staffing',
    tagline: 'Warehouse, Production & Logistics',
    icon: Factory,
    defaultOrgType: 'warehouse_logistics',
    defaultHoursWeek: '40.0 Hours / Week',
    defaultHoursDay: '8.0 Hours / Day',
    defaultDuration: 'Temp-to-Hire (90-Day Evaluation)',
    credentialPlaceholder: 'e.g. OSHA 10/30, Sit-Down / Stand-Up Reach Forklift Certification, Valid Driver License',
    defaultCredential: 'OSHA / Forklift Equipment Card',
    budgetPlaceholder: 'e.g. $24 – $32 / hour (Target Bill Rate)',
    orgTypes: [
      { value: 'warehouse_logistics', label: 'Warehouse & Fulfillment Center' },
      { value: 'manufacturing_plant', label: 'Manufacturing & Industrial Plant' },
      { value: 'distribution_hub', label: 'Regional Distribution Center' },
      { value: 'packaging_production', label: 'Packaging & Production Facility' },
      { value: 'freight_terminal', label: 'Logistics & Freight Terminal' }
    ],
    defaultRoles: [
      'Stand-Up Reach Forklift Operator',
      'Sit-Down Electric Forklift Driver',
      'Warehouse Order Picker & Packer',
      'Material Handler & Inventory Clerk',
      'Assembly Line Production Worker',
      'Machine Operator & Line Tender',
      'Shipping & Receiving Clerk',
      'Quality Control (QC) Inspector',
      'Packaging & Palletizing Associate',
      'Logistics & Dispatch Coordinator'
    ]
  }
};

export default function RequestStaffForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;

  const [selectedIndustry, setSelectedIndustry] = useState<Industry>('education');

  // Step 1: Organization & Contact Info
  const [formData, setFormData] = useState({
    org_name: '',
    org_type: 'public_district',
    state: '',
    city: '',
    site_zip_code: '',
    contact_name: '',
    job_title: '',
    email: '',
    phone: '',
    // Step 3: Schedule & Logistics
    expected_start_date: '',
    end_date: '',
    hours_per_week: '37.5 Hours / Week',
    hours_per_day: '7.5 Hours / Day',
    tax_model: 'Statutory W-2 & 1099 Flexible',
    contract_duration: 'Full Academic Year (10 Months)',
    work_arrangement: 'On-site Facility Placement',
    schedule_type: 'Full-time',
    additional_requirements: '',
    // Step 4: Consent & Verification
    privacy_consent: false,
    marketing_consent: false,
    security_verified: false,
    security_token: '',
    security_answer: '',
    honeypot: '',
    // Tracking
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    referrer: '',
    landing_page: ''
  });

  // Step 2: Multi-position Selection
  const [positions, setPositions] = useState<PositionRow[]>([
    {
      category: 'special_education',
      role_title: 'Special Education Teacher (Resource / Inclusion)',
      vacancies_needed: 1,
      credentials_required: 'State Educator License (PEL / LBS1)',
      hourly_budget: '$65 – $80 / hour',
      notes: ''
    }
  ]);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [confirmationData, setConfirmationData] = useState<{ leadId?: string; requestId?: string; emailWarning?: string } | null>(null);

  // Capture UTM parameters on client mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const ind = urlParams.get('industry') as Industry;
      if (ind && ['education', 'healthcare', 'light_industrial'].includes(ind)) {
        handleIndustrySwitch(ind);
      }

      setFormData(prev => ({
        ...prev,
        utm_source: urlParams.get('utm_source') || '',
        utm_medium: urlParams.get('utm_medium') || '',
        utm_campaign: urlParams.get('utm_campaign') || '',
        referrer: document.referrer || '',
        landing_page: window.location.pathname
      }));
    }
  }, []);

  const handleIndustrySwitch = (industry: Industry) => {
    setSelectedIndustry(industry);
    const config = INDUSTRY_CONFIG[industry];
    setFormData(prev => ({
      ...prev,
      org_type: config.defaultOrgType,
      hours_per_week: config.defaultHoursWeek,
      hours_per_day: config.defaultHoursDay,
      contract_duration: config.defaultDuration
    }));

    // Reset default initial position
    const defaultRole = config.defaultRoles[0];
    setPositions([
      {
        category: industry === 'healthcare' ? 'nursing' : industry === 'light_industrial' ? 'warehouse' : 'special_education',
        role_title: defaultRole,
        vacancies_needed: 1,
        credentials_required: config.defaultCredential,
        hourly_budget: industry === 'light_industrial' ? '$25 – $30 / hr' : '$65 – $85 / hr',
        notes: ''
      }
    ]);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  // Position Management
  const addPosition = () => {
    const config = INDUSTRY_CONFIG[selectedIndustry];
    setPositions(prev => [
      ...prev,
      {
        category: selectedIndustry === 'healthcare' ? 'nursing' : selectedIndustry === 'light_industrial' ? 'warehouse' : 'therapy',
        role_title: config.defaultRoles[1] || config.defaultRoles[0],
        vacancies_needed: 1,
        credentials_required: config.defaultCredential,
        hourly_budget: selectedIndustry === 'light_industrial' ? '$25 – $30 / hr' : '$65 – $85 / hr',
        notes: ''
      }
    ]);
  };

  const removePosition = (index: number) => {
    if (positions.length > 1) {
      setPositions(prev => prev.filter((_, idx) => idx !== index));
    }
  };

  const updatePosition = (index: number, field: keyof PositionRow, value: any) => {
    setPositions(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Step Validation
  const validateStep = (step: number): boolean => {
    setSubmitError('');
    if (step === 1) {
      if (!formData.org_name.trim()) {
        setSubmitError('Please enter your organization, facility, or district name.');
        return false;
      }
      if (!formData.state) {
        setSubmitError('Please select your state.');
        return false;
      }
      if (!formData.site_zip_code.trim()) {
        setSubmitError('Please provide the 5-digit zip code of the work site or campus.');
        return false;
      }
      if (!formData.contact_name.trim()) {
        setSubmitError('Please provide a primary contact person name.');
        return false;
      }
      if (!formData.job_title.trim()) {
        setSubmitError('Please provide your professional title (e.g. Director of Special Education / HR Director).');
        return false;
      }
      if (!formData.email.trim() || !formData.email.includes('@')) {
        setSubmitError('Please provide a valid work email address.');
        return false;
      }
      if (!formData.phone.trim()) {
        setSubmitError('Please provide a direct telephone number.');
        return false;
      }
    }

    if (step === 2) {
      if (positions.length === 0) {
        setSubmitError('Please configure at least one requested professional role.');
        return false;
      }
      for (const pos of positions) {
        if (!pos.role_title.trim()) {
          setSubmitError('Please select or specify the name of the position.');
          return false;
        }
        if (pos.vacancies_needed < 1) {
          setSubmitError('Total number of positions must be at least 1.');
          return false;
        }
        if ((selectedIndustry === 'education' || selectedIndustry === 'healthcare') && !pos.credentials_required.trim()) {
          setSubmitError('Please specify the license or credential required for ' + pos.role_title + '.');
          return false;
        }
      }
    }

    if (step === 3) {
      if (!formData.expected_start_date) {
        setSubmitError('Please select the expected start date for coverage.');
        return false;
      }
      if (!formData.hours_per_week) {
        setSubmitError('Please specify total working hours per week.');
        return false;
      }
      if (!formData.hours_per_day) {
        setSubmitError('Please specify total working hours a day.');
        return false;
      }
    }

    if (step === 4) {
      if (!formData.privacy_consent) {
        setSubmitError('You must agree to the Privacy Policy and Terms & Conditions to proceed.');
        return false;
      }
      if (!formData.security_verified) {
        setSubmitError('Please solve the arithmetic security verification challenge.');
        return false;
      }
    }

    return true;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, totalSteps));
      window.scrollTo({ top: 150, behavior: 'smooth' });
    }
  };

  const prevStep = () => {
    setSubmitError('');
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(4)) return;

    setIsSubmitting(true);
    setSubmitError('');

    const payload = {
      industry: selectedIndustry,
      org_name: formData.org_name,
      org_type: formData.org_type,
      state: formData.state,
      city: formData.city,
      site_zip_code: formData.site_zip_code,
      contact_name: formData.contact_name,
      job_title: formData.job_title,
      email: formData.email,
      phone: formData.phone,
      expected_start_date: formData.expected_start_date,
      start_date: formData.expected_start_date,
      end_date: formData.end_date,
      hours_per_week: formData.hours_per_week,
      hours_per_day: formData.hours_per_day,
      contract_duration: formData.contract_duration,
      work_arrangement: formData.work_arrangement,
      schedule_type: formData.schedule_type,
      additional_requirements: formData.additional_requirements,
      privacy_consent: formData.privacy_consent,
      marketing_consent: formData.marketing_consent,
      security_token: formData.security_token,
      security_answer: formData.security_answer,
      positions: positions,
      honeypot: formData.honeypot,
      utm_source: formData.utm_source,
      utm_medium: formData.utm_medium,
      utm_campaign: formData.utm_campaign,
      referrer: formData.referrer,
      landing_page: formData.landing_page
    };

    let apiSaved = false;
    let apiRejected = false;
    let serverEmailDelivered = false;
    let respLeadId = '';
    let respReqId = `REQ-${Date.now().toString().slice(-6)}`;

    // Primary Dispatch: Backend API route (writes to Supabase/Store)
    try {
      const response = await fetch('/api/staffing-request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.success) {
        apiSaved = true;
        respLeadId = data.leadId || '';
        respReqId = data.requestId || data.referenceCode || respReqId;
        serverEmailDelivered = Boolean(data.emailDelivered);
      } else if (response.status >= 400 && response.status < 500) {
        apiRejected = true;
        setSubmitError(data?.error || 'Please review your form fields and try again.');
      } else if (data?.error) {
        setSubmitError(data.error);
      }
    } catch (apiErr) {
      console.warn('[Direct API attempt failed, initiating Web3Forms fallback]', apiErr);
    }

    // Client-Side Browser Web3Forms Dispatch (runs whenever server email was not delivered)
    let clientEmailDelivered = false;
    let clientEmailError = '';
    if (!apiRejected && !serverEmailDelivered) {
      const positionsFormatted = positions
        .map(
          (p, idx) =>
            `[Position #${idx + 1}] ${p.role_title} | Vacancies: ${p.vacancies_needed} | License/Credential: ${p.credentials_required || 'Standard'} | Hourly Budget/Rate: ${p.hourly_budget || 'To be discussed'} | Notes: ${p.notes || 'None'}`
        )
        .join('\n\n');

      const w3 = await submitWeb3FormsClient({
        subject: `[USAMont Staffing Request] ${formData.org_name} - ${INDUSTRY_CONFIG[selectedIndustry].label} (${respReqId})`,
        replyto: formData.email,
        name: formData.contact_name,
        email: formData.email,
        'Client Organization': formData.org_name,
        'Industry Division': INDUSTRY_CONFIG[selectedIndustry].label,
        'Facility Type': formData.org_type,
        'Contact Person': `${formData.contact_name} (${formData.job_title})`,
        'Work Email': formData.email,
        'Phone Number': formData.phone,
        Location: `${formData.city ? `${formData.city}, ` : ''}${formData.state}`,
        'Work Site Zip Code': formData.site_zip_code,
        'Target Start Date': formData.expected_start_date,
        'Target End Date': formData.end_date || 'Full Term',
        'Hours Per Week': formData.hours_per_week,
        'Hours Per Day': formData.hours_per_day,
        'Tax & Payroll Model': formData.tax_model,
        'Positions & Requirements': positionsFormatted,
        'Engagement Model': `${formData.contract_duration} • ${formData.work_arrangement}`,
        'Schedule Type': formData.schedule_type,
        'Additional Instructions': formData.additional_requirements || 'None',
        'Reference ID': respReqId
      });

      clientEmailDelivered = w3.success;
      if (!w3.success) {
        clientEmailError = w3.message || 'Email relay did not confirm delivery.';
      }
    }

    setIsSubmitting(false);

    const isSuccess = !apiRejected && (apiSaved || clientEmailDelivered);
    if (isSuccess) {
      setSubmitError('');
      setSubmitSuccess(true);
      setConfirmationData({
        leadId: respLeadId,
        requestId: respReqId,
        emailWarning:
          !serverEmailDelivered && !clientEmailDelivered && clientEmailError
            ? `Your staffing request was saved (${respReqId}), but the automated email relay reported: ${clientEmailError}. Please email info@usamont.com if urgent.`
            : undefined
      });
      window.scrollTo({ top: 100, behavior: 'smooth' });
    } else if (!apiRejected) {
      setSubmitError(
        clientEmailError
          ? `Unable to transmit request (${clientEmailError}). Please email info@usamont.com directly.`
          : 'Unable to transmit request at this time. Please call our direct desk at (800) 555-8726 or email info@usamont.com directly.'
      );
    }
  };

  if (submitSuccess) {
    const config = INDUSTRY_CONFIG[selectedIndustry];
    return (
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-xl max-w-2xl mx-auto text-left animate-fadeIn">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        
        <span className="text-xs font-bold uppercase tracking-wider text-[#BC0605] block mb-1">
          {config.label} Intake Confirmed
        </span>
        <h2 className="font-editorial text-3xl font-bold text-[#012150] mb-3">
          Staffing Requirement Received
        </h2>
        
        <p className="text-sm text-[#475569] leading-relaxed mb-6">
          Thank you for trusting USAMont. Our dedicated {config.label.toLowerCase()} coordinators are reviewing your caseload, facility requirements, and state-specific credential requirements. Notification has been logged for <strong>info@usamont.com</strong>.
        </p>

        {confirmationData?.emailWarning && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 mb-6">
            {confirmationData.emailWarning}
          </p>
        )}

        <div className="p-5 rounded-2xl bg-[#FBFAF8] border border-slate-200 space-y-2.5 text-xs text-[#012150] mb-8 font-medium">
          <div className="flex justify-between">
            <span className="text-[#475569]">Client Organization:</span>
            <span className="font-bold">{formData.org_name} ({formData.state} • Zip {formData.site_zip_code})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#475569]">Contact Person:</span>
            <span>{formData.contact_name} ({formData.email})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#475569]">Target Term:</span>
            <span>Start: {formData.expected_start_date} {formData.end_date ? `to ${formData.end_date}` : ''}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#475569]">Schedule:</span>
            <span>{formData.hours_per_week} • {formData.hours_per_day}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#475569]">Positions Requested:</span>
            <span className="font-bold text-[#BC0605]">
              {positions.reduce((acc, p) => acc + Number(p.vacancies_needed), 0)} Total Vacancy(ies)
            </span>
          </div>
          {confirmationData?.requestId && (
            <div className="flex justify-between border-t border-slate-200/80 pt-2 font-mono">
              <span className="text-[#475569]">Intake Reference ID:</span>
              <span className="font-bold">{confirmationData.requestId}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href="/"
            className="btn-navy py-3.5 px-6 text-xs text-center font-bold"
          >
            Return to Homepage
          </a>
          <button
            type="button"
            onClick={() => {
              setSubmitSuccess(false);
              setCurrentStep(1);
            }}
            className="py-3.5 px-6 rounded-xl border border-slate-300 text-xs text-center font-bold text-[#012150] hover:bg-slate-50 transition-colors"
          >
            Submit Another Request
          </button>
        </div>
      </div>
    );
  }

  const currentConfig = INDUSTRY_CONFIG[selectedIndustry];

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 max-w-3xl mx-auto">
      
      {/* Honeypot field */}
      <input 
        type="text" 
        name="honeypot" 
        value={formData.honeypot} 
        onChange={handleInputChange} 
        className="hidden" 
        tabIndex={-1} 
        autoComplete="off" 
      />

      {/* Step Progress Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between text-xs font-bold text-[#475569] mb-3">
          <span className="uppercase tracking-wider text-[#BC0605]">Step {currentStep} of {totalSteps}</span>
          <span>{
            currentStep === 1 ? 'Industry & Organization' :
            currentStep === 2 ? 'Positions, Credentials & Budget' :
            currentStep === 3 ? 'Schedule & Working Hours' : 'Verification & Consent'
          }</span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-[#012150] to-[#BC0605] transition-all duration-300"
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        
        {/* =====================================================================
            STEP 1: INDUSTRY SELECTION & ORGANIZATION INFO
        ====================================================================== */}
        {currentStep === 1 && (
          <div className="space-y-6 text-left">
            <div>
              <h3 className="font-editorial text-2xl text-[#012150] font-bold">Select Industry & Organization</h3>
              <p className="text-xs text-[#475569] mt-1">
                USAMont provides specialized staffing solutions across education, healthcare, and light industrial sectors.
              </p>
            </div>

            {/* Three Industry Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {(Object.keys(INDUSTRY_CONFIG) as Industry[]).map((indKey) => {
                const item = INDUSTRY_CONFIG[indKey];
                const IconComponent = item.icon;
                const isSelected = selectedIndustry === indKey;

                return (
                  <button
                    key={indKey}
                    type="button"
                    onClick={() => handleIndustrySwitch(indKey)}
                    className={`p-4 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'border-[#012150] bg-[#F0F4FA] shadow-sm ring-2 ring-[#012150]/15'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2.5 ${
                      isSelected ? 'bg-[#012150] text-white' : 'bg-slate-100 text-[#475569]'
                    }`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-[#012150] block">{item.label}</span>
                    <span className="text-[11px] text-[#475569] block mt-0.5 leading-snug">{item.tagline}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">
                  Organization, Facility, or District Name *
                </label>
                <input 
                  type="text" 
                  name="org_name" 
                  value={formData.org_name} 
                  onChange={handleInputChange} 
                  placeholder={
                    selectedIndustry === 'education' ? 'e.g. Oakridge Consolidated School District' :
                    selectedIndustry === 'healthcare' ? 'e.g. Piedmont Regional Medical Center' :
                    'e.g. Apex Distribution & Supply Chain LLC'
                  } 
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">
                  Facility / Organization Type *
                </label>
                <select 
                  name="org_type" 
                  value={formData.org_type} 
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                >
                  {currentConfig.orgTypes.map(ot => (
                    <option key={ot.value} value={ot.value}>{ot.label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">
                  State *
                </label>
                <select 
                  name="state" 
                  value={formData.state} 
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                  required
                >
                  <option value="">Select State</option>
                  {US_STATES.map(s => (
                    <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">
                  City / Campus Location *
                </label>
                <input 
                  type="text" 
                  name="city" 
                  value={formData.city} 
                  onChange={handleInputChange} 
                  placeholder="e.g. Charlotte" 
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#BC0605]" />
                  <span>Zip Code of the Site / Facility *</span>
                </label>
                <input 
                  type="text" 
                  name="site_zip_code" 
                  value={formData.site_zip_code} 
                  onChange={handleInputChange} 
                  placeholder="e.g. 77450" 
                  maxLength={10}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20 font-mono"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">
                  Primary Contact Person *
                </label>
                <input 
                  type="text" 
                  name="contact_name" 
                  value={formData.contact_name} 
                  onChange={handleInputChange} 
                  placeholder="e.g. Sarah Jenkins" 
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">
                  Professional Title *
                </label>
                <input 
                  type="text" 
                  name="job_title" 
                  value={formData.job_title} 
                  onChange={handleInputChange} 
                  placeholder={
                    selectedIndustry === 'education' ? 'e.g. Director of Special Education' :
                    selectedIndustry === 'healthcare' ? 'e.g. Director of Clinical Operations' :
                    'e.g. VP of Supply Chain / Operations'
                  } 
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">
                  Work Email *
                </label>
                <input 
                  type="email" 
                  name="email" 
                  value={formData.email} 
                  onChange={handleInputChange} 
                  placeholder="name@organization.org" 
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">
                  Direct Telephone Number *
                </label>
                <input 
                  type="tel" 
                  name="phone" 
                  value={formData.phone} 
                  onChange={handleInputChange} 
                  placeholder="(555) 000-0000" 
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                  required
                />
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            STEP 2: POSITIONS, CREDENTIALS & BUDGET
        ====================================================================== */}
        {currentStep === 2 && (
          <div className="space-y-6 text-left">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-editorial text-2xl text-[#012150] font-bold">Positions, Credentials & Billing</h3>
                <p className="text-xs text-[#475569] mt-1">
                  Specify the position title, headcount, licensing requirements, and hourly budget for this {currentConfig.label.toLowerCase()} assignment.
                </p>
              </div>

              <button
                type="button"
                onClick={addPosition}
                className="btn-outline-navy py-2 px-3.5 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Position</span>
              </button>
            </div>

            <div className="space-y-4">
              {positions.map((pos, index) => (
                <div key={index} className="p-4 sm:p-5 rounded-2xl bg-[#FBFAF8] border border-slate-200 relative space-y-3.5 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs font-bold text-[#012150] flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-[#012150] text-white text-[10px] flex items-center justify-center font-bold">
                        {index + 1}
                      </span>
                      <span>Position Requirement #{index + 1}</span>
                    </span>
                    {positions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePosition(index)}
                        className="text-xs text-red-600 hover:text-red-800 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                    {/* 1. Name of the Position */}
                    <div className="sm:col-span-8 space-y-1">
                      <label className="text-xs font-semibold text-[#012150] block">
                        Name of the Position *
                      </label>
                      <input
                        type="text"
                        list={`roles-list-${index}`}
                        value={pos.role_title}
                        onChange={(e) => updatePosition(index, 'role_title', e.target.value)}
                        placeholder="Type or select position title"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20 font-bold"
                        required
                      />
                      <datalist id={`roles-list-${index}`}>
                        {currentConfig.defaultRoles.map((r, i) => (
                          <option key={i} value={r} />
                        ))}
                      </datalist>
                    </div>

                    {/* 2. Total No. of Positions */}
                    <div className="sm:col-span-4 space-y-1">
                      <label className="text-xs font-semibold text-[#012150] block">
                        Total No. of Positions *
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={pos.vacancies_needed}
                        onChange={(e) => updatePosition(index, 'vacancies_needed', parseInt(e.target.value) || 1)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20 font-bold text-center"
                        required
                      />
                    </div>

                    {/* 3. License or Credential Required */}
                    <div className="sm:col-span-7 space-y-1">
                      <label className="text-xs font-semibold text-[#012150] block flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-[#BC0605]" />
                        <span>License or Credential Required *</span>
                      </label>
                      <input
                        type="text"
                        value={pos.credentials_required}
                        onChange={(e) => updatePosition(index, 'credentials_required', e.target.value)}
                        placeholder={currentConfig.credentialPlaceholder}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                        required
                      />
                      <span className="text-[10px] text-slate-500 block">
                        Specify state board licenses, ASHA CCC, PEL/LBS1, RN, or equipment certifications.
                      </span>
                    </div>

                    {/* 4. Hourly Billing Rate or Hourly Budget */}
                    <div className="sm:col-span-5 space-y-1">
                      <label className="text-xs font-semibold text-[#012150] block flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Hourly Billing Rate or Hourly Budget</span>
                      </label>
                      <input
                        type="text"
                        value={pos.hourly_budget}
                        onChange={(e) => updatePosition(index, 'hourly_budget', e.target.value)}
                        placeholder={currentConfig.budgetPlaceholder}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20 font-medium"
                      />
                      <span className="text-[10px] text-slate-500 block">
                        Target bill rate range or budgeted hourly cap.
                      </span>
                    </div>

                    {/* 5. Notes */}
                    <div className="sm:col-span-12 space-y-1">
                      <label className="text-xs font-semibold text-[#012150] block">
                        Caseload / Shift / Department Details (Optional)
                      </label>
                      <input
                        type="text"
                        value={pos.notes}
                        onChange={(e) => updatePosition(index, 'notes', e.target.value)}
                        placeholder="e.g. Mild/Moderate caseload, bilingual preference, or day/night rotation"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-[#F0F4FA] text-xs text-[#012150] flex items-center justify-between font-semibold border border-[#D0DBEC]">
              <span>Total Vacancies Configured:</span>
              <span className="font-extrabold text-[#BC0605] text-sm">
                {positions.reduce((acc, p) => acc + Number(p.vacancies_needed), 0)} Professional(s)
              </span>
            </div>
          </div>
        )}

        {/* =====================================================================
            STEP 3: SCHEDULE & WORKING HOURS
        ====================================================================== */}
        {currentStep === 3 && (
          <div className="space-y-6 text-left">
            <div>
              <h3 className="font-editorial text-2xl text-[#012150] font-bold">Schedule, Dates & Working Hours</h3>
              <p className="text-xs text-[#475569] mt-1">
                Provide operational dates, weekly hours, and daily working hours for this intake.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Start Date */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#BC0605]" />
                  <span>Start Date *</span>
                </label>
                <input
                  type="date"
                  name="expected_start_date"
                  value={formData.expected_start_date}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20 font-medium"
                  required
                />
              </div>

              {/* End Date */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <span>End Date (or Term Completion) *</span>
                </label>
                <input
                  type="date"
                  name="end_date"
                  value={formData.end_date}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20 font-medium"
                  required
                />
              </div>

              {/* Total Working Hours Per Week */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#012150]" />
                  <span>Total Working Hours Per Week *</span>
                </label>
                <select
                  name="hours_per_week"
                  value={formData.hours_per_week}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                  required
                >
                  <option value="37.5 Hours / Week">37.5 Hours / Week (Standard School Caseload)</option>
                  <option value="40.0 Hours / Week">40.0 Hours / Week (Standard Full-Time 5x8)</option>
                  <option value="36.0 Hours / Week">36.0 Hours / Week (Healthcare 3x12 Shift)</option>
                  <option value="35.0 Hours / Week">35.0 Hours / Week (Elementary Schedule)</option>
                  <option value="48.0 Hours / Week">48.0 Hours / Week (Surge / Overtime Block)</option>
                  <option value="Part-time (20–30 Hours / Week)">Part-time (20–30 Hours / Week)</option>
                  <option value="Per-Diem / PRN Flexible">Per-Diem / PRN Flexible Schedule</option>
                </select>
              </div>

              {/* Total Working Hours a Day */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#012150]" />
                  <span>Total Working Hours a Day *</span>
                </label>
                <select
                  name="hours_per_day"
                  value={formData.hours_per_day}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                  required
                >
                  <option value="7.5 Hours / Day">7.5 Hours / Day (Standard School Bell Day)</option>
                  <option value="8.0 Hours / Day">8.0 Hours / Day (Standard 8-Hour Shift)</option>
                  <option value="12.0 Hours / Shift">12.0 Hours / Shift (Acute Care Hospital Shift)</option>
                  <option value="7.0 Hours / Day">7.0 Hours / Day (Early Childhood Day)</option>
                  <option value="10.0 Hours / Shift">10.0 Hours / Shift (4x10 Schedule)</option>
                  <option value="Flexible Daily Hours">Flexible Daily Hours</option>
                </select>
              </div>

              {/* Work Arrangement */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">Work Arrangement</label>
                <select
                  name="work_arrangement"
                  value={formData.work_arrangement}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                >
                  <option value="On-site Facility Placement">On-site Campus / Facility Placement</option>
                  <option value="Hybrid Model">Hybrid (On-site & Remote)</option>
                  <option value="Virtual / Telepractice">Virtual / Telepractice (Teletherapy/Telehealth)</option>
                </select>
              </div>

              {/* Contract Duration */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">Contract Duration</label>
                <select
                  name="contract_duration"
                  value={formData.contract_duration}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                >
                  <option value="Full Academic Year (10 Months)">Full Academic Year (10 Months)</option>
                  <option value="13-Week Contract / Block">13-Week Contract / Block (Standard Healthcare)</option>
                  <option value="Semester / 6-Month Term">Semester / 6-Month Term</option>
                  <option value="Temp-to-Hire (90-Day Trial)">Temp-to-Hire (90-Day Evaluation)</option>
                  <option value="Direct Hire / Permanent Placement">Direct Hire / Permanent Placement</option>
                  <option value="Per-Diem / PRN Shift Coverage">Per-Diem / PRN Shift Coverage</option>
                </select>
              </div>

              {/* Tax & Payroll Framework (W-2 vs 1099) */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-[#012150] block flex items-center justify-between">
                  <span>Payroll & Tax Engagement Framework</span>
                  <span className="text-[11px] font-bold text-[#BC0605]">W-2 & 1099 Available</span>
                </label>
                <select
                  name="tax_model"
                  value={formData.tax_model}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20 font-medium"
                >
                  <option value="Statutory W-2 & 1099 Flexible">Both W-2 & 1099 Flexible (Client SOW / Candidate Preference)</option>
                  <option value="Statutory W-2 (Direct Payroll & Statutory Withholding)">Statutory W-2 (Direct Payroll & Statutory Tax Withholding)</option>
                  <option value="1099 Independent Contractor (Corporate / Specialty LLC)">1099 Independent Contractor (Specialty / Corporate Entity)</option>
                </select>
              </div>

              {/* Additional Scope */}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-[#012150] block">Additional Scope or Instructions</label>
                <textarea
                  name="additional_requirements"
                  value={formData.additional_requirements}
                  onChange={handleInputChange}
                  rows={3}
                  placeholder="Detail any specific software/EHR platforms (e.g. Epic, Cerner, IEP Direct), caseload distributions, or urgent timeline constraints..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                />
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            STEP 4: REVIEW, VERIFICATION & CONSENT
        ====================================================================== */}
        {currentStep === 4 && (
          <div className="space-y-6 text-left">
            <div>
              <h3 className="font-editorial text-2xl text-[#012150] font-bold">Review & Security Verification</h3>
              <p className="text-xs text-[#475569] mt-1">
                Please verify your complete staffing specification below before submitting. Notification will be dispatched to <strong>info@usamont.com</strong>.
              </p>
            </div>

            {/* Comprehensive Summary Review Card */}
            <div className="p-5 rounded-2xl bg-[#FBFAF8] border border-slate-200 space-y-3 text-xs text-[#012150]">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-[#475569]">Industry & Facility:</span>
                <span className="font-bold">{currentConfig.label} • {formData.org_name} ({formData.state} • Zip: {formData.site_zip_code})</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-[#475569]">Contact:</span>
                <span>{formData.contact_name} — {formData.job_title} ({formData.email} • {formData.phone})</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-[#475569]">Term & Hours:</span>
                <span className="font-bold">
                  Start: {formData.expected_start_date} {formData.end_date ? `| End: ${formData.end_date}` : ''} | {formData.hours_per_week} ({formData.hours_per_day})
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-[#475569]">Engagement Model:</span>
                <span>{formData.contract_duration} • {formData.work_arrangement}</span>
              </div>
              <div>
                <span className="text-[#475569] block mb-2 font-bold uppercase tracking-wider text-[11px]">
                  Configured Positions & Requirements ({positions.reduce((acc, p) => acc + Number(p.vacancies_needed), 0)} Total Vacancies):
                </span>
                <div className="space-y-2">
                  {positions.map((p, i) => (
                    <div key={i} className="p-3 bg-white rounded-xl border border-slate-200">
                      <div className="flex justify-between font-bold text-xs text-[#012150]">
                        <span>Position #{i + 1}: {p.role_title}</span>
                        <span className="text-[#BC0605]">{p.vacancies_needed} vacancy(ies)</span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-1">
                        <strong>License / Credential:</strong> {p.credentials_required || 'Standard Licensure'}
                      </div>
                      {p.hourly_budget && (
                        <div className="text-[11px] text-emerald-700 mt-0.5">
                          <strong>Hourly Rate / Budget:</strong> {p.hourly_budget}
                        </div>
                      )}
                      {p.notes && (
                        <div className="text-[10px] text-slate-500 italic mt-1">
                          "{p.notes}"
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Security Verification Challenge */}
            <SecurityVerification
              onVerifyChange={(isVerified, answer, token) => {
                setFormData(prev => ({
                  ...prev,
                  security_verified: isVerified,
                  security_answer: answer,
                  security_token: token
                }));
              }}
            />

            {/* Consent Checkboxes with USAMont links */}
            <ConsentCheckboxes
              privacyAccepted={formData.privacy_consent}
              onPrivacyChange={(checked) => setFormData(prev => ({ ...prev, privacy_consent: checked }))}
              smsAccepted={formData.marketing_consent}
              onSmsChange={(checked) => setFormData(prev => ({ ...prev, marketing_consent: checked }))}
              showSmsOption={true}
            />
          </div>
        )}

        {/* Global Error Notice */}
        {submitError && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2 mt-6">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{submitError}</span>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-8 border-t border-slate-100 mt-8">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={prevStep}
              className="py-3 px-5 rounded-xl border border-slate-200 text-xs font-bold text-[#012150] hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : <div />}

          {currentStep < totalSteps ? (
            <button
              type="button"
              onClick={nextStep}
              className="btn-red py-3 px-6 text-xs font-bold inline-flex items-center gap-2"
            >
              <span>Continue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting || !formData.privacy_consent || !formData.security_verified}
              className="btn-red py-3.5 px-8 text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Transmitting Intake to info@usamont.com...</span>
                </>
              ) : (
                <>
                  <span>Submit Staffing Request</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          )}
        </div>

      </form>
    </div>
  );
}
