import React, { useState, useEffect } from 'react';
import {
  Building2,
  Mail,
  User,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck
} from 'lucide-react';
import type { Industry } from '@/types';
import SecurityVerification from '@/components/forms/SecurityVerification';
import ConsentCheckboxes from '@/components/forms/ConsentCheckboxes';
import { submitWeb3FormsClient } from '@/lib/web3forms-client';

interface RequestStaffFormProps {
  sourcePage?: string;
  defaultIndustry?: Industry;
  embedded?: boolean;
}

const VALID_INDUSTRIES: Industry[] = ['education', 'healthcare', 'light_industrial'];

export default function RequestStaffForm({
  sourcePage,
  defaultIndustry,
  embedded = false
}: RequestStaffFormProps) {
  const [contactName, setContactName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [email, setEmail] = useState('');

  // Hidden / silent context metadata (never shown to user)
  const [resolvedSourcePage, setResolvedSourcePage] = useState(sourcePage || '/request-staff/');
  const [resolvedIndustry, setResolvedIndustry] = useState<Industry | undefined>(defaultIndustry);

  // Security & consent
  const [honeypot, setHoneypot] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [smsAccepted, setSmsAccepted] = useState(false);
  const [securityVerified, setSecurityVerified] = useState(false);
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [securityToken, setSecurityToken] = useState('');

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [securityError, setSecurityError] = useState('');
  const [consentError, setConsentError] = useState('');
  const [submittedResult, setSubmittedResult] = useState<{
    referenceId: string;
    organizationName: string;
    email: string;
    emailDelivered: boolean;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentPath = window.location.pathname || '/';
    if (!sourcePage) {
      setResolvedSourcePage(currentPath);
    }

    const params = new URLSearchParams(window.location.search);
    const paramIndustry = params.get('industry') as Industry | null;
    if (paramIndustry && VALID_INDUSTRIES.includes(paramIndustry)) {
      setResolvedIndustry(paramIndustry);
    } else if (!defaultIndustry) {
      if (currentPath.includes('education')) setResolvedIndustry('education');
      else if (currentPath.includes('healthcare')) setResolvedIndustry('healthcare');
      else if (currentPath.includes('light-industrial')) setResolvedIndustry('light_industrial');
    }
  }, [sourcePage, defaultIndustry]);

  const validateEmailFormat = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

  const handleReset = () => {
    setContactName('');
    setOrganizationName('');
    setEmail('');
    setPrivacyAccepted(false);
    setSmsAccepted(false);
    setSecurityVerified(false);
    setSecurityAnswer('');
    setSecurityToken('');
    setErrorMsg('');
    setSecurityError('');
    setConsentError('');
    setSubmittedResult(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSecurityError('');
    setConsentError('');

    if (honeypot.trim().length > 0) {
      setErrorMsg('Unable to process this request.');
      return;
    }

    const cleanContact = contactName.trim();
    const cleanOrg = organizationName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanContact) {
      setErrorMsg('Please enter the name of the contact person.');
      return;
    }
    if (!cleanOrg) {
      setErrorMsg('Please enter your organization name.');
      return;
    }
    if (!validateEmailFormat(cleanEmail)) {
      setErrorMsg('Please enter a valid organization email address.');
      return;
    }
    if (!securityVerified) {
      setSecurityError('Please solve the security verification problem above.');
      return;
    }
    if (!privacyAccepted) {
      setConsentError('Please agree to the Privacy Policy and Terms & Conditions to proceed.');
      return;
    }

    setSubmitting(true);
    const submittedAt = new Date().toISOString();
    let referenceId = 'REQ-' + Date.now().toString().slice(-6);
    let apiSaved = false;
    let apiRejected = false;
    let serverEmailDelivered = false;
    let errText = 'Unable to submit staffing request. Please try again.';

    try {
      const response = await fetch('/api/staffing-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact_name: cleanContact,
          organization_name: cleanOrg,
          org_name: cleanOrg,
          email: cleanEmail,
          source_page: resolvedSourcePage,
          industry: resolvedIndustry,
          submitted_at: submittedAt,
          privacy_consent: privacyAccepted,
          sms_consent: smsAccepted,
          security_verified: securityVerified,
          security_answer: securityAnswer,
          security_token: securityToken,
          website: honeypot
        })
      });

      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) {
        apiSaved = true;
        referenceId = data.referenceCode || data.requestId || referenceId;
        serverEmailDelivered = Boolean(data.emailDelivered);
      } else if (response.status >= 400 && response.status < 500) {
        apiRejected = true;
        errText = data?.error || errText;
      } else if (data?.error) {
        errText = data.error;
      }
    } catch {
      // Allow browser Web3Forms fallback below when network/server is unreachable
    }

    let clientEmailDelivered = false;
    if (!apiRejected && !serverEmailDelivered) {
      const w3Result = await submitWeb3FormsClient({
        subject: `[USAMont Staffing Request] ${cleanOrg}`,
        replyto: cleanEmail,
        name: cleanContact,
        email: cleanEmail,
        'Reference Code': referenceId,
        'Contact Person Name': cleanContact,
        'Organization Name': cleanOrg,
        'Organization Email': cleanEmail,
        'Source Page': resolvedSourcePage,
        'Submitted At': submittedAt
      });
      clientEmailDelivered = w3Result.success;
      if (!apiSaved && !clientEmailDelivered && w3Result.message) {
        errText = w3Result.message;
      }
    }

    setSubmitting(false);

    if (!apiRejected && (apiSaved || clientEmailDelivered)) {
      setSubmittedResult({
        referenceId,
        organizationName: cleanOrg,
        email: cleanEmail,
        emailDelivered: serverEmailDelivered || clientEmailDelivered
      });
      return;
    }

    setErrorMsg(errText);
  };

  if (submittedResult) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={
          embedded
            ? 'bg-[#FBFAF8] rounded-2xl p-6 sm:p-8 border border-[#D0DBEC] text-left shadow-sm space-y-5'
            : 'max-w-2xl mx-auto bg-white rounded-2xl p-8 sm:p-10 border border-[#D0DBEC] text-left shadow-lg space-y-6'
        }
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F0F4FA] border border-[#D0DBEC] flex items-center justify-center shrink-0 text-[#012150]">
            <CheckCircle2 className="w-6 h-6 text-[#BC0605]" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#BC0605]">
              Inquiry Received
            </span>
            <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-[#012150] leading-tight">
              Thank You — Our Team Will Contact You Shortly
            </h3>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
          We have received your staffing inquiry for{' '}
          <strong className="text-[#012150]">{submittedResult.organizationName}</strong>. A USAMont
          representative will reach out to{' '}
          <strong className="text-[#012150]">{submittedResult.email}</strong> shortly to discuss your
          workforce needs.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-200 text-xs text-[#475569]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#012150]" />
            <span>
              Reference Code:{' '}
              <strong className="font-mono text-[#012150]">{submittedResult.referenceId}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="font-semibold text-[#012150] hover:text-[#BC0605] underline cursor-pointer transition-colors"
          >
            Submit another inquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        embedded
          ? 'bg-[#FBFAF8] rounded-2xl p-6 sm:p-7 border border-[#D0DBEC] shadow-md text-left'
          : 'max-w-2xl mx-auto bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden text-left'
      }
    >
      {!embedded && (
        <div className="bg-[#012150] px-6 sm:px-8 py-6 text-white">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#D0DBEC] mb-1">
            Client Staffing Desk
          </p>
          <h2 className="font-editorial text-2xl font-bold text-white">
            Start Your Staffing Inquiry
          </h2>
          <p className="text-xs sm:text-sm text-white/80 mt-1">
            Share your contact details below and a USAMont specialist will follow up directly.
          </p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className={embedded ? 'space-y-4' : 'p-6 sm:p-8 space-y-5'}
      >
        {/* Honeypot anti-bot field (hidden from users) */}
        <input
          type="text"
          name="website"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        {/* Silent metadata inputs */}
        <input type="hidden" name="source_page" value={resolvedSourcePage} />
        {resolvedIndustry && <input type="hidden" name="industry" value={resolvedIndustry} />}

        {/* Field 1: Name of the Contact Person */}
        <div>
          <label
            htmlFor={embedded ? 'embedded-contact-name' : 'staffing-contact-name'}
            className="block text-xs font-bold text-[#012150] mb-1.5"
          >
            Name of the Contact Person <span className="text-[#BC0605]">*</span>
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={embedded ? 'embedded-contact-name' : 'staffing-contact-name'}
              type="text"
              name="contact_name"
              required
              autoComplete="name"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="e.g., Sarah Jenkins"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm text-[#0F172A] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#012150] focus:border-[#012150]"
            />
          </div>
        </div>

        {/* Field 2: Organization Name */}
        <div>
          <label
            htmlFor={embedded ? 'embedded-org-name' : 'staffing-org-name'}
            className="block text-xs font-bold text-[#012150] mb-1.5"
          >
            Organization Name <span className="text-[#BC0605]">*</span>
          </label>
          <div className="relative">
            <Building2 className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={embedded ? 'embedded-org-name' : 'staffing-org-name'}
              type="text"
              name="organization_name"
              required
              autoComplete="organization"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="e.g., Oakridge School District or St. Mary's Medical Center"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm text-[#0F172A] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#012150] focus:border-[#012150]"
            />
          </div>
        </div>

        {/* Field 3: Organization Email */}
        <div>
          <label
            htmlFor={embedded ? 'embedded-org-email' : 'staffing-org-email'}
            className="block text-xs font-bold text-[#012150] mb-1.5"
          >
            Organization Email <span className="text-[#BC0605]">*</span>
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={embedded ? 'embedded-org-email' : 'staffing-org-email'}
              type="email"
              name="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g., s.jenkins@organization.org"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm text-[#0F172A] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#012150] focus:border-[#012150]"
            />
          </div>
        </div>

        {/* Arithmetic Security Verification */}
        <SecurityVerification
          onVerifyChange={(verified, answer, token) => {
            setSecurityVerified(verified);
            setSecurityAnswer(answer);
            setSecurityToken(token);
            if (verified) setSecurityError('');
          }}
          error={securityError}
        />

        {/* Compliant Consent Checkboxes & PHI/SSN Notice */}
        <ConsentCheckboxes
          privacyAccepted={privacyAccepted}
          onPrivacyChange={(checked) => {
            setPrivacyAccepted(checked);
            if (checked) setConsentError('');
          }}
          smsAccepted={smsAccepted}
          onSmsChange={setSmsAccepted}
          showSmsOption={true}
          error={consentError}
        />

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-[#BC0605] font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full px-6 py-3.5 rounded-xl bg-[#BC0605] hover:bg-[#9C0504] disabled:opacity-60 text-white font-bold text-sm transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Submitting Request...</span>
            </>
          ) : (
            <>
              <span>Submit Staffing Request</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
