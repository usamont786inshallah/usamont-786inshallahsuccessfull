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
  error
}: ConsentCheckboxesProps) {
  const handleChange = (checked: boolean) => {
    onPrivacyChange(checked);
    if (onSmsChange) {
      onSmsChange(checked);
    }
  };

  return (
    <div className="space-y-2 text-left pt-2">
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#FBFAF8] border border-slate-200/90 shadow-sm transition-colors hover:border-[#012150]/30">
        <div className="flex items-center h-5 mt-0.5 shrink-0">
          <input
            id="unified-consent-checkbox"
            name="privacy_consent"
            type="checkbox"
            checked={privacyAccepted}
            onChange={(e) => handleChange(e.target.checked)}
            required
            className="w-4 h-4 rounded border-slate-300 text-[#BC0605] focus:ring-[#BC0605]/20 cursor-pointer"
          />
        </div>
        <label htmlFor="unified-consent-checkbox" className="text-xs text-[#334155] leading-relaxed cursor-pointer select-none">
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

      {error && !privacyAccepted && (
        <p className="text-xs text-[#BC0605] font-semibold pl-2">
          {error}
        </p>
      )}
    </div>
  );
}
