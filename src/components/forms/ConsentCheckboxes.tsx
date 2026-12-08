import React from 'react';

interface ConsentCheckboxesProps {
  privacyAccepted: boolean;
  onPrivacyChange: (accepted: boolean) => void;
  smsAccepted?: boolean;
  onSmsChange?: (accepted: boolean) => void;
  showSmsOption?: boolean;
  error?: string;
}

export default function ConsentCheckboxes({
  privacyAccepted,
  onPrivacyChange,
  smsAccepted = false,
  onSmsChange,
  showSmsOption = true,
  error
}: ConsentCheckboxesProps) {
  const showError = Boolean(error && !privacyAccepted);

  return (
    <div className="space-y-3 text-left pt-2">
      {/* Sensitive Data & Privacy Notice */}
      <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-900 leading-relaxed">
        <strong>Notice:</strong> Do not submit patient health information (PHI), Social Security numbers, or confidential medical records through this form.
      </div>

      {/* Required Privacy Policy & Terms Consent (Unchecked by Default) */}
      <div
        className={`flex items-start gap-3 p-4 rounded-2xl bg-[#FBFAF8] border shadow-sm transition-colors ${
          showError
            ? 'border-[#BC0605] bg-[#FDF2F2]/40'
            : 'border-slate-200/90 hover:border-[#012150]/30'
        }`}
      >
        <div className="flex items-center h-5 mt-0.5 shrink-0">
          <input
            id="privacy-consent-checkbox"
            name="privacy_consent"
            type="checkbox"
            checked={privacyAccepted}
            onChange={(e) => onPrivacyChange(e.target.checked)}
            required
            aria-invalid={showError}
            aria-describedby={showError ? 'privacy-consent-error' : undefined}
            className="w-4 h-4 rounded border-slate-300 text-[#BC0605] accent-[#BC0605] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BC0605] focus-visible:ring-offset-2 cursor-pointer"
          />
        </div>
        <label
          htmlFor="privacy-consent-checkbox"
          className="text-xs text-[#334155] leading-relaxed cursor-pointer select-none"
        >
          <strong className="font-semibold text-[#012150]">Required:</strong> I have read and agree to the{' '}
          <a
            href="/privacy-policy/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#012150] hover:text-[#BC0605] underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#012150] rounded"
            onClick={(e) => e.stopPropagation()}
          >
            Privacy Policy
          </a>{' '}
          and{' '}
          <a
            href="/terms-and-conditions/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#012150] hover:text-[#BC0605] underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#012150] rounded"
            onClick={(e) => e.stopPropagation()}
          >
            Terms &amp; Conditions
          </a>
          .
        </label>
      </div>

      {/* Separate Optional TCPA-Compliant Marketing / SMS Consent (Unchecked by Default) */}
      {showSmsOption && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#FBFAF8] border border-slate-200/80 transition-colors hover:border-[#012150]/25">
          <div className="flex items-center h-5 mt-0.5 shrink-0">
            <input
              id="marketing-consent-checkbox"
              name="marketing_consent"
              type="checkbox"
              checked={smsAccepted}
              onChange={(e) => onSmsChange?.(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#BC0605] accent-[#BC0605] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#012150] focus-visible:ring-offset-2 cursor-pointer"
            />
          </div>
          <label
            htmlFor="marketing-consent-checkbox"
            className="text-xs text-[#475569] leading-relaxed cursor-pointer select-none"
          >
            <strong className="font-semibold text-[#012150]">Optional:</strong> I agree to receive SMS/text messages, phone calls, and emails from <strong className="font-semibold text-[#012150]">USAMont</strong> regarding staffing services, job opportunities, and account updates. Message &amp; data rates may apply. Reply STOP to opt out and HELP for assistance.
          </label>
        </div>
      )}

      {showError && (
        <p id="privacy-consent-error" role="alert" className="text-xs text-[#BC0605] font-semibold pl-1">
          {error}
        </p>
      )}
    </div>
  );
}
