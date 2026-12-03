import React, { useState } from 'react';
import SecurityVerification from '@/components/forms/SecurityVerification';
import ConsentCheckboxes from '@/components/forms/ConsentCheckboxes';
import { ArrowRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    organization: '',
    industry: 'general',
    topic: 'Staffing Requirement Inquiry',
    message: '',
    privacy_consent: false,
    marketing_consent: false,
    security_verified: false,
    security_answer: '',
    security_token: '',
    honeypot: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (formData.honeypot) return;

    if (!formData.name.trim() || !formData.email.includes('@') || !formData.message.trim()) {
      setErrorMsg('Please complete your name, valid email address, and message.');
      return;
    }

    if (!formData.security_verified) {
      setErrorMsg('Please solve the security arithmetic verification before sending.');
      return;
    }

    if (!formData.privacy_consent) {
      setErrorMsg('Please review and accept the Privacy Policy and Terms & Conditions.');
      return;
    }

    setIsSubmitting(true);
    let ok = false;
    let refCode = `CNT-${Date.now().toString().slice(-6)}`;

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        ok = true;
        refCode = json.referenceCode || json.referenceId || refCode;
      } else if (json?.error) {
        setErrorMsg(json.error);
      }
    } catch {
      // Fall through to Web3Forms fallback
    }

    if (!ok) {
      try {
        const w3Res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            access_key: 'e61be9ac-6fbf-4a9b-b370-4ebc116eb7fb',
            subject: `[USAMont Contact] ${formData.name} - ${formData.topic} (${refCode})`,
            from_name: 'USAMont Website',
            replyto: formData.email,
            name: formData.name,
            email: formData.email,
            Phone: formData.phone || 'Not provided',
            Organization: formData.organization || 'Not provided',
            Industry: formData.industry,
            Topic: formData.topic,
            Message: formData.message,
            'Reference ID': refCode
          })
        });
        const w3Data = await w3Res.json().catch(() => null);
        if (w3Res.ok && w3Data?.success) {
          ok = true;
          setErrorMsg('');
        }
      } catch {
        // Handled below
      }
    }

    setIsSubmitting(false);

    if (ok) {
      setSubmittedRef(refCode);
      setFormData((prev) => ({
        ...prev,
        name: '',
        email: '',
        phone: '',
        organization: '',
        message: '',
        privacy_consent: false,
        marketing_consent: false,
        security_verified: false,
        security_answer: ''
      }));
    } else if (!errorMsg) {
      setErrorMsg('Unable to send your message right now. Please email info@usamont.com directly.');
    }
  };

  if (submittedRef) {
    return (
      <div
        role="status"
        className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4 text-left"
      >
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#BC0605] block">
            Message Dispatched
          </span>
          <h3 className="font-editorial text-2xl font-bold text-[#012150] mt-1">
            Inquiry Received Successfully
          </h3>
          <p className="text-sm text-[#475569] mt-2 leading-relaxed">
            Thank you for reaching out. Your inquiry (Reference:{' '}
            <strong className="font-mono text-[#012150]">{submittedRef}</strong>) has been delivered to{' '}
            <strong>info@usamont.com</strong>. A coordinator will respond within one business day.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSubmittedRef(null)}
          className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#012150] hover:bg-[#FBFAF8]"
        >
          Send Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-left">
      <input
        type="text"
        name="honeypot"
        value={formData.honeypot}
        onChange={handleChange}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
      />

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#FDF2F2] border border-[#F8CECE] text-xs font-semibold text-[#BC0605] flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="text-xs font-bold text-[#012150] block">
            Your Full Name *
          </label>
          <input
            id="contact-name"
            type="text"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Jordan Hayes"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FBFAF8] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="text-xs font-bold text-[#012150] block">
            Email Address *
          </label>
          <input
            id="contact-email"
            type="email"
            name="email"
            required
            value={formData.email}
            onChange={handleChange}
            placeholder="name@organization.org"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FBFAF8] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="contact-phone" className="text-xs font-bold text-[#012150] block">
            Phone Number (Optional)
          </label>
          <input
            id="contact-phone"
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="(555) 000-0000"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FBFAF8] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-org" className="text-xs font-bold text-[#012150] block">
            Organization / Facility
          </label>
          <input
            id="contact-org"
            type="text"
            name="organization"
            value={formData.organization}
            onChange={handleChange}
            placeholder="e.g. Lincoln School District / Regional Health"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FBFAF8] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="contact-industry" className="text-xs font-bold text-[#012150] block">
            Industry Vertical
          </label>
          <select
            id="contact-industry"
            name="industry"
            value={formData.industry}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FBFAF8] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
          >
            <option value="general">General / Multi-Industry</option>
            <option value="education">Education Staffing</option>
            <option value="healthcare">Healthcare Staffing</option>
            <option value="light_industrial">Light Industrial Staffing</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-topic" className="text-xs font-bold text-[#012150] block">
            Inquiry Topic
          </label>
          <select
            id="contact-topic"
            name="topic"
            value={formData.topic}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FBFAF8] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
          >
            <option value="Staffing Requirement Inquiry">Staffing Requirement Inquiry</option>
            <option value="Candidate Career Inquiry">Candidate Career Inquiry (W-2 / 1099)</option>
            <option value="Credentialing & Licensure">Licensing / Credentialing Question</option>
            <option value="General Partnership">General Partnership</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contact-message" className="text-xs font-bold text-[#012150] block">
          Your Message *
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          required
          value={formData.message}
          onChange={handleChange}
          placeholder="Please describe your staffing need, clinical specialty, or inquiry details..."
          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#FBFAF8] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20 leading-relaxed"
        />
      </div>

      <SecurityVerification
        onVerifyChange={(isVerified, answer, token) => {
          setFormData((prev) => ({
            ...prev,
            security_verified: isVerified,
            security_answer: answer,
            security_token: token
          }));
        }}
      />

      <ConsentCheckboxes
        privacyAccepted={formData.privacy_consent}
        onPrivacyChange={(checked) => setFormData((prev) => ({ ...prev, privacy_consent: checked }))}
        smsAccepted={formData.marketing_consent}
        onSmsChange={(checked) => setFormData((prev) => ({ ...prev, marketing_consent: checked }))}
        showSmsOption={true}
      />

      <div className="pt-2">
        <button
          type="submit"
          disabled={isSubmitting || !formData.privacy_consent || !formData.security_verified}
          className="btn-red py-3.5 px-8 text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Sending to info@usamont.com...</span>
            </>
          ) : (
            <>
              <span>Send Message</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
