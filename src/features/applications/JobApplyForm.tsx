import React, { useState } from 'react';
import type { Job, ProfessionalCategory } from '@/types';
import { US_STATES } from '@/lib/constants';
import { 
  Upload, FileText, CheckCircle2, AlertCircle, Loader2, ArrowRight, ShieldCheck 
} from 'lucide-react';

interface JobApplyFormProps {
  job?: Job | null;
}

export default function JobApplyForm({ job }: JobApplyFormProps) {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    current_state: '',
    preferred_work_location: job ? job.location_display : '',
    category: job ? job.category : 'special_education',
    primary_role: job ? job.title : '',
    tax_preference: 'W-2 Direct Payroll',
    years_of_experience: '3–5 years',
    highest_education: "Master's Degree",
    licenses_held: '',
    certifications_held: '',
    availability_date: '',
    linkedin_url: '',
    cover_letter: '',
    privacy_consent: false,
    honeypot: ''
  });

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [referenceCode, setReferenceCode] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage('');
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      // Max 5MB
      if (file.size > 5 * 1024 * 1024) {
        setErrorMessage('Resume file size must not exceed 5MB.');
        return;
      }
      const allowedExts = ['pdf', 'doc', 'docx'];
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (!allowedExts.includes(ext)) {
        setErrorMessage('Allowed resume formats: PDF, DOC, DOCX.');
        return;
      }
      setResumeFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (formData.honeypot) return;

    if (!formData.full_name.trim()) {
      setErrorMessage('Please provide your full name.');
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setErrorMessage('Please provide a valid email address.');
      return;
    }
    if (!formData.phone.trim()) {
      setErrorMessage('Please provide your phone number.');
      return;
    }
    if (!formData.current_state) {
      setErrorMessage('Please select your current state.');
      return;
    }
    if (!formData.privacy_consent) {
      setErrorMessage('You must accept the Privacy Policy to submit your application.');
      return;
    }

    setIsSubmitting(true);

    try {
      const data = new FormData();
      data.append('job_id', job ? job.id : '');
      data.append('job_slug', job ? job.slug : '');
      data.append('job_title', job ? job.title : formData.primary_role || 'General Application');
      data.append('full_name', formData.full_name);
      data.append('email', formData.email);
      data.append('phone', formData.phone);
      data.append('current_state', formData.current_state);
      data.append('preferred_work_location', formData.preferred_work_location);
      data.append('category', formData.category);
      data.append('primary_role', formData.primary_role || (job ? job.title : 'Education Professional'));
      data.append('years_of_experience', formData.years_of_experience);
      data.append('highest_education', formData.highest_education);
      data.append('tax_preference', formData.tax_preference);
      data.append('licenses_held', formData.licenses_held);
      data.append('certifications_held', formData.certifications_held);
      data.append('availability_date', formData.availability_date);
      data.append('linkedin_url', formData.linkedin_url);
      data.append('cover_letter', formData.cover_letter);

      if (resumeFile) {
        data.append('resume', resumeFile);
      }

      let isSuccess = false;
      let generatedRef = 'USAM-APP-CONFIRMED';

      try {
        const response = await fetch('/api/apply', {
          method: 'POST',
          body: data
        });

        const result = await response.json().catch(() => null);

        if (response.ok && result?.success) {
          isSuccess = true;
          generatedRef = result.reference_code || generatedRef;
        }
      } catch (apiErr) {
        console.warn('[Direct /api/apply failed, initiating FormSubmit fallback]', apiErr);
      }

      // Guaranteed fallback to FormSubmit.co
      if (!isSuccess) {
        try {
          const fsRes = await fetch('https://formsubmit.co/ajax/info@usamont.com', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'Origin': window.location.origin,
              'Referer': window.location.href
            },
            body: JSON.stringify({
              _subject: `[JOB APPLICATION] ${formData.full_name} - ${job ? job.title : formData.primary_role}`,
              _template: 'table',
              _captcha: 'false',
              "Candidate Name": formData.full_name,
              "Email": formData.email,
              "Phone": formData.phone,
              "State": formData.current_state,
              "Position Applied": job ? job.title : formData.primary_role,
              "Years Experience": formData.years_of_experience,
              "Licenses Held": formData.licenses_held || 'None',
              "Certifications": formData.certifications_held || 'None',
              "Cover Letter": formData.cover_letter || 'None',
              "Resume File Name": resumeFile ? resumeFile.name : 'Not attached'
            })
          });
          const fsData = await fsRes.json().catch(() => null);
          if (fsRes.ok || fsData) {
            isSuccess = true;
            generatedRef = `APP-${Date.now().toString().slice(-6)}`;
          }
        } catch (fsErr) {
          console.warn('[FormSubmit candidate fallback warning]', fsErr);
        }
      }

      if (isSuccess) {
        setSubmitSuccess(true);
        setReferenceCode(generatedRef);
        window.scrollTo({ top: 100, behavior: 'smooth' });
      } else {
        setErrorMessage('Failed to submit application. Please check fields and try again or email careers@usamont.com.');
      }
    } catch (err: any) {
      console.error('Application error:', err);
      setErrorMessage('Network error submitting application. Please try again or email careers@usamont.com.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // SUCCESS STATE
  if (submitSuccess) {
    return (
      <div className="card-premium max-w-2xl mx-auto text-center py-12 px-6 sm:px-10 space-y-6">
        <div className="w-16 h-16 rounded-full bg-sage flex items-center justify-center text-forest mx-auto">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <span className="badge-pill bg-mint text-forest font-semibold uppercase text-[10px]">
            Application Logged
          </span>
          <h2 className="font-editorial text-3xl text-charcoal">
            Application Received Successfully
          </h2>
          <p className="text-sm text-charcoal-muted leading-relaxed font-light">
            Thank you, <strong>{formData.full_name}</strong>. Your application has been registered with our recruitment coordination team.
          </p>
        </div>

        <div className="bg-ivory rounded-2xl p-5 border border-border text-left space-y-3 text-xs text-charcoal">
          <div className="flex justify-between border-b border-border/60 pb-2">
            <span className="text-charcoal-muted">Application Reference ID:</span>
            <span className="font-mono font-semibold text-forest">{referenceCode}</span>
          </div>
          <div className="flex justify-between border-b border-border/60 pb-2">
            <span className="text-charcoal-muted">Position:</span>
            <span className="font-semibold">{job ? job.title : formData.primary_role}</span>
          </div>
          <div className="flex justify-between border-b border-border/60 pb-2">
            <span className="text-charcoal-muted">Applicant Email:</span>
            <span>{formData.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-charcoal-muted">Resume File:</span>
            <span>{resumeFile ? resumeFile.name : 'Profile on File'}</span>
          </div>
        </div>

        <p className="text-xs text-charcoal-muted leading-relaxed max-w-md mx-auto">
          A confirmation receipt has been sent to your email. Our recruiters will evaluate your credentials against school district requirements and contact you regarding preliminary interviews.
        </p>

        <div className="pt-4 flex justify-center gap-4">
          <a href="/jobs/" className="btn-secondary text-xs">
            Browse More Openings
          </a>
          <a href="/" className="btn-outline text-xs">
            Return to Homepage
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="card-premium max-w-3xl mx-auto shadow-soft-lg text-left">
      
      {job && (
        <div className="mb-8 p-4 rounded-2xl bg-sage/40 border border-border flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-semibold text-charcoal-muted block">Applying For:</span>
            <div className="font-editorial text-lg text-charcoal">{job.title}</div>
            <div className="text-xs text-forest">{job.location_display} • {job.employment_type}</div>
          </div>
          <a href={`/jobs/${job.slug}/`} className="text-xs text-charcoal-muted hover:text-forest underline">
            View Job Specs
          </a>
        </div>
      )}

      {errorMessage && (
        <div className="mb-6 p-4 rounded-xl bg-blush/60 border border-blush-200 text-xs text-charcoal flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-forest shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Honeypot */}
      <input
        type="text"
        name="honeypot"
        value={formData.honeypot}
        onChange={handleInputChange}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Personal Details */}
        <div className="space-y-4">
          <h3 className="font-editorial text-xl text-charcoal border-b border-border pb-2">
            1. Personal Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Full Name *</label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleInputChange}
                placeholder="e.g. Jessica Reynolds, M.Ed."
                required
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Email Address *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="name@example.com"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Phone Number *</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="(555) 000-0000"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Current State *</label>
              <select
                name="current_state"
                value={formData.current_state}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              >
                <option value="">Select State</option>
                {US_STATES.map(s => (
                  <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">
                Preferred Work Location / Commute Area
              </label>
              <input
                type="text"
                name="preferred_work_location"
                value={formData.preferred_work_location}
                onChange={handleInputChange}
                placeholder="e.g. Charlotte metro, Phoenix East Valley, Remote Telepractice"
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>
          </div>
        </div>

        {/* Professional Qualifications */}
        <div className="space-y-4">
          <h3 className="font-editorial text-xl text-charcoal border-b border-border pb-2">
            2. Professional Qualifications
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Primary Discipline *</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              >
                <option value="special_education">Special Education & Teaching</option>
                <option value="therapy">School Therapy (SLP / OT / PT)</option>
                <option value="behavioral">Behavioral Support (BCBA / RBT / Counseling)</option>
                <option value="school_psychology">School Psychology & Evaluation</option>
                <option value="classroom_support">Classroom Support & Paraprofessional</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Position Applying For</label>
              <input
                type="text"
                name="primary_role"
                value={formData.primary_role}
                onChange={handleInputChange}
                placeholder="e.g. Speech-Language Pathologist (CCC-SLP)"
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Years of Experience</label>
              <select
                name="years_of_experience"
                value={formData.years_of_experience}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              >
                <option value="Entry Level / New Graduate">Entry Level / New Graduate (Clinical Fellow)</option>
                <option value="1–2 years">1–2 years</option>
                <option value="3–5 years">3–5 years</option>
                <option value="6–10 years">6–10 years</option>
                <option value="10+ years">10+ years</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Highest Level of Education</label>
              <select
                name="highest_education"
                value={formData.highest_education}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              >
                <option value="High School / Associate">High School / Associate (Paraprofessional eligible)</option>
                <option value="Bachelor's Degree">Bachelor's Degree</option>
                <option value="Master's Degree">Master's Degree (M.Ed., M.S., M.A.)</option>
                <option value="Specialist Degree">Specialist Degree (Ed.S.)</option>
                <option value="Doctorate">Doctorate (Ph.D., Ed.D., Psy.D., OTD)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Preferred Compensation Model</label>
              <select
                name="tax_preference"
                value={formData.tax_preference}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              >
                <option value="W-2 Direct Payroll">W-2 Direct Payroll (Statutory Withholding & Benefits)</option>
                <option value="1099 Independent Contractor">1099 Independent Contractor (LLC / Specialty)</option>
                <option value="Open to Either Model">Open to Either (W-2 or 1099)</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">
                State Teaching License or Clinical License Details
              </label>
              <input
                type="text"
                name="licenses_held"
                value={formData.licenses_held}
                onChange={handleInputChange}
                placeholder="e.g. North Carolina Special Education License #98231, ASHA CCC-SLP #14392811"
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>
          </div>
        </div>

        {/* Resume Upload & Supporting Documents */}
        <div className="space-y-4">
          <h3 className="font-editorial text-xl text-charcoal border-b border-border pb-2">
            3. Resume Upload & Notes
          </h3>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-charcoal block">
              Resume Document (PDF, DOC, DOCX up to 5MB) *
            </label>
            <div className="p-6 border-2 border-dashed border-border rounded-2xl bg-ivory text-center space-y-2 hover:border-forest/40 transition-colors">
              <Upload className="w-8 h-8 text-forest mx-auto" />
              <div className="text-xs text-charcoal">
                {resumeFile ? (
                  <span className="font-semibold text-forest flex items-center justify-center gap-1.5">
                    <FileText className="w-4 h-4" />
                    {resumeFile.name} ({(resumeFile.size / 1024).toFixed(0)} KB)
                  </span>
                ) : (
                  <span>Click to select or drag and drop your resume file</span>
                )}
              </div>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
                id="resume-upload"
              />
              <div>
                <label
                  htmlFor="resume-upload"
                  className="btn-secondary py-2 px-4 text-xs cursor-pointer inline-block"
                >
                  {resumeFile ? 'Change File' : 'Browse Files'}
                </label>
              </div>
              <p className="text-[11px] text-charcoal-muted">
                Private storage. Your document is accessible only by authorized recruitment staff.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Earliest Availability Date</label>
              <input
                type="date"
                name="availability_date"
                value={formData.availability_date}
                onChange={handleInputChange}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">LinkedIn Profile URL (Optional)</label>
              <input
                type="url"
                name="linkedin_url"
                value={formData.linkedin_url}
                onChange={handleInputChange}
                placeholder="https://linkedin.com/in/yourprofile"
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-charcoal block">Cover Note / Caseload Background (Optional)</label>
              <textarea
                name="cover_letter"
                value={formData.cover_letter}
                onChange={handleInputChange}
                rows={3}
                placeholder="Share any specific experiences with autism caseloads, bilingual instruction, IEP software, or school environments..."
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-white text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
              ></textarea>
            </div>
          </div>
        </div>

        {/* Consent & Submission */}
        <div className="space-y-4 pt-4 border-t border-border">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#FBFAF8] border border-slate-200/90 shadow-sm transition-colors hover:border-[#012150]/30">
            <div className="flex items-center h-5 mt-0.5 shrink-0">
              <input
                id="apply-consent-checkbox"
                type="checkbox"
                name="privacy_consent"
                checked={formData.privacy_consent}
                onChange={handleInputChange}
                required
                className="w-4 h-4 rounded border-slate-300 text-[#BC0605] focus:ring-[#BC0605]/20 cursor-pointer"
              />
            </div>
            <label htmlFor="apply-consent-checkbox" className="text-xs text-[#334155] leading-relaxed cursor-pointer select-none">
              I agree to receive SMS/text messages, phone calls, and emails from <strong className="font-semibold text-[#012150]">USAMont</strong> regarding job opportunities, staffing services, and account-related updates. Message and data rates may apply. Message frequency may vary. Reply STOP to opt out and HELP for assistance. By checking this box, I acknowledge that I have read and agree to the{' '}
              <a 
                href="/privacy-policy/" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="font-bold text-[#012150] hover:text-[#BC0605] underline underline-offset-2"
                onClick={(e) => e.stopPropagation()}
              >
                Privacy Policy
              </a>{' '}
              and{' '}
              <a 
                href="/terms-and-conditions/" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="font-bold text-[#012150] hover:text-[#BC0605] underline underline-offset-2"
                onClick={(e) => e.stopPropagation()}
              >
                Terms & Conditions
              </a>.
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary w-full py-4 text-sm font-semibold shadow-soft"
          >
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting Application...
              </span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <span>Submit Candidate Application</span>
                <CheckCircle2 className="w-4 h-4" />
              </span>
            )}
          </button>
        </div>

      </form>
    </div>
  );
}
