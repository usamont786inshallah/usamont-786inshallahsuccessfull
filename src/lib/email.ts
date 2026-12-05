import { supabaseAdmin, isLiveSupabaseConfigured } from '@/lib/supabase';
import type { Industry } from '@/types';

const resendApiKey = import.meta.env.RESEND_API_KEY || '';
const web3FormsAccessKey =
  import.meta.env.WEB3FORMS_ACCESS_KEY ||
  process.env.WEB3FORMS_ACCESS_KEY ||
  'e61be9ac-6fbf-4a9b-b370-4ebc116eb7fb';

const emailFrom = import.meta.env.EMAIL_FROM || 'USAMont Staffing <notifications@usamont.com>';
const unifiedInboxEmail = 'info@usamont.com';

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  tags?: { name: string; value: string }[];
  templateName?: string;
  metadata?: Record<string, any>;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  simulated?: boolean;
}

export interface NotificationDispatchSummary {
  delivered: boolean;
  web3Delivered: boolean;
  resendDelivered: boolean;
  message?: string;
}

function buildDispatchSummary(
  web3Result: { success: boolean; message?: string },
  emailResults: PromiseSettledResult<EmailResult>[]
): NotificationDispatchSummary {
  const internalResult = emailResults[1];
  const resendDelivered = Boolean(
    internalResult?.status === 'fulfilled' && internalResult.value.success && !internalResult.value.simulated
  );

  return {
    delivered: Boolean(web3Result.success || resendDelivered),
    web3Delivered: web3Result.success,
    resendDelivered,
    message: web3Result.message
  };
}

/**
 * Log email delivery attempt to database audit trail
 */
async function logEmailDelivery(
  to: string,
  subject: string,
  templateName: string,
  status: 'sent' | 'failed' | 'queued',
  error?: string,
  metadata: Record<string, any> = {}
) {
  if (isLiveSupabaseConfigured && supabaseAdmin) {
    try {
      await supabaseAdmin.from('email_logs').insert({
        recipient_email: to,
        template_name: templateName,
        subject,
        status,
        error_message: error,
        metadata
      });
    } catch (e) {
      console.warn('[Email Audit Log Warning]', e);
    }
  }
}

/**
 * Primary real-time notification dispatcher to info@usamont.com via Web3Forms API
 */
export async function dispatchToWeb3Forms(
  payload: Record<string, any>,
  templateName = 'web3forms_dispatch'
): Promise<{ success: boolean; message?: string }> {
  const subject =
    payload.subject ||
    `[USAMont Portal] New Submission from ${payload.name || payload['Contact Person'] || payload['Organization / District'] || 'Website'}`;

  try {
    const requestBody: Record<string, any> = {
      access_key: web3FormsAccessKey,
      subject,
      from_name: 'USAMont Website',
      ...payload
    };

    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(requestBody),
      signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(4500) : undefined
    });

    const data = await res.json().catch(() => null);
    const isOk = Boolean(res.ok && data?.success);

    await logEmailDelivery(
      unifiedInboxEmail,
      subject,
      templateName,
      isOk ? 'sent' : 'failed',
      isOk ? undefined : data?.message || `HTTP ${res.status}`,
      { provider: 'web3forms', response: data }
    );

    if (!isOk) {
      console.warn('[Web3Forms Dispatch Warning]', data || res.status);
    }

    return {
      success: isOk,
      message: data?.message || (isOk ? 'Notification delivered' : 'Web3Forms delivery error')
    };
  } catch (err: any) {
    const msg = err?.message || 'Network error dispatching to Web3Forms';
    console.warn('[Web3Forms Dispatch Error]', msg);
    await logEmailDelivery(unifiedInboxEmail, subject, templateName, 'failed', msg, {
      provider: 'web3forms'
    });
    return { success: false, message: msg };
  }
}

/**
 * Sends a transactional email using Resend API if configured,
 * otherwise logs the email content safely for auditing.
 */
export async function sendTransactionalEmail(payload: EmailPayload): Promise<EmailResult> {
  const templateName = payload.templateName || 'general_notification';

  if (resendApiKey && resendApiKey.startsWith('re_')) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: emailFrom,
          to: payload.to,
          subject: payload.subject,
          html: payload.html,
          reply_to: payload.replyTo,
          tags: payload.tags
        })
      });

      const data = await response.json();
      if (response.ok) {
        await logEmailDelivery(payload.to, payload.subject, templateName, 'sent', undefined, {
          resendId: data.id,
          ...payload.metadata
        });
        return { success: true, messageId: data.id };
      } else {
        const errMsg = data.message || 'Failed to deliver email via Resend';
        console.error('[Resend Error]', data);
        await logEmailDelivery(payload.to, payload.subject, templateName, 'failed', errMsg, payload.metadata);
        return { success: false, error: errMsg };
      }
    } catch (err: any) {
      console.error('[Email Transport Error]', err);
      const errMsg = err.message || 'Network error delivering email';
      await logEmailDelivery(payload.to, payload.subject, templateName, 'failed', errMsg, payload.metadata);
      return { success: false, error: errMsg };
    }
  }

  await logEmailDelivery(payload.to, payload.subject, templateName, 'queued', undefined, {
    simulated: true,
    ...payload.metadata
  });
  return { success: true, messageId: `mock-msg-${Date.now()}`, simulated: true };
}

/**
 * Branded HTML email template wrapper in official USAMont Navy & Red identity
 */
export function formatBrandedEmail(title: string, bodyContent: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0F172A; line-height: 1.6; background-color: #FBFAF8; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 28px auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; }
    .header { background: #012150; color: #FFFFFF; padding: 28px 32px; border-bottom: 4px solid #BC0605; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 700; color: #FFFFFF; letter-spacing: -0.01em; }
    .content { padding: 32px; font-size: 14px; color: #334155; }
    .badge { display: inline-block; padding: 4px 12px; background: #FDF2F2; color: #BC0605; border: 1px solid #F8CECE; border-radius: 9999px; font-size: 11px; font-weight: 700; text-transform: uppercase; margin-bottom: 12px; letter-spacing: 0.05em; }
    .card { background: #FBFAF8; border: 1px solid #E2E8F0; border-radius: 12px; padding: 18px 20px; margin: 18px 0; }
    .footer { background: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 20px 32px; font-size: 12px; color: #64748B; text-align: center; }
    .btn { display: inline-block; padding: 12px 24px; background: #BC0605; color: #FFFFFF; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 13px; margin-top: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${title}</h1>
    </div>
    <div class="content">
      ${bodyContent}
    </div>
    <div class="footer">
      <strong>USAMont — Talent & Workforce Solutions</strong><br>
      3306 S FRY RD APT 1013, KATY, TX 77450<br>
      info@usamont.com | https://usamont.com
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Triggers Client Staffing Confirmation & Unified Internal Alert to info@usamont.com
 */
export async function sendStaffingRequestNotifications(data: {
  contact_name: string;
  job_title?: string;
  email: string;
  phone?: string;
  org_name: string;
  org_type?: string;
  state?: string;
  city?: string;
  site_zip_code?: string;
  industry?: Industry;
  positions: {
    role_title: string;
    vacancies_needed: number;
    category?: string;
    credentials_required?: string;
    hourly_budget?: string;
    notes?: string;
  }[];
  expected_start_date?: string;
  end_date?: string;
  hours_per_week?: string;
  hours_per_day?: string;
  tax_model?: string;
  contract_duration?: string;
  work_arrangement?: string;
  schedule_type?: string;
  notes?: string;
  referenceId?: string;
}) {
  const refCode = data.referenceId || `REQ-${Date.now().toString().slice(-6)}`;
  const industryLabel =
    data.industry === 'healthcare'
      ? 'Healthcare Staffing'
      : data.industry === 'light_industrial'
        ? 'Light Industrial Staffing'
        : 'Education Staffing';

  const positionsDetailString = data.positions
    .map((p, idx) => {
      return `Position #${idx + 1}: ${p.role_title} | Headcount: ${p.vacancies_needed} | License/Credential: ${p.credentials_required || 'Standard Licensure'} | Hourly Budget/Rate: ${p.hourly_budget || 'To be discussed'} | Notes: ${p.notes || 'None'}`;
    })
    .join('\n\n');

  const web3Result = await dispatchToWeb3Forms(
    {
      subject: `[USAMont Staffing Request] ${data.org_name} - ${industryLabel} (${refCode})`,
      replyto: data.email,
      name: data.contact_name,
      email: data.email,
      'Reference ID': refCode,
      'Organization / Facility': data.org_name,
      'Industry Vertical': industryLabel,
      'Organization Type': data.org_type || 'Facility',
      'Contact Person': `${data.contact_name}${data.job_title ? ` (${data.job_title})` : ''}`,
      'Work Email': data.email,
      'Direct Phone': data.phone || 'N/A',
      'City & State': `${data.city ? `${data.city}, ` : ''}${data.state || ''}`,
      'Work Site Zip Code': data.site_zip_code || 'Not specified',
      'Target Start Date': data.expected_start_date || 'Immediate',
      'Target End Date': data.end_date || 'Full Term',
      'Hours Per Week': data.hours_per_week || 'Standard Full-Time',
      'Hours Per Day': data.hours_per_day || 'Standard Shift',
      'Payroll & Tax Framework': data.tax_model || 'W-2 / 1099 Flexible',
      'Engagement Model': `${data.contract_duration || 'Contract Assignment'} • ${data.work_arrangement || 'On-site'}`,
      'Schedule Type': data.schedule_type || 'Full-time',
      'Requested Positions & Requirements': positionsDetailString,
      'Additional Instructions': data.notes || 'None'
    },
    'staffing_request_web3forms'
  );

  const positionsSummary = data.positions
    .map(
      (p) =>
        `<li><strong>${p.role_title}</strong>: ${p.vacancies_needed} position(s)${p.credentials_required ? ` (Req: ${p.credentials_required})` : ''}${p.hourly_budget ? ` • Budget: ${p.hourly_budget}` : ''}</li>`
    )
    .join('');

  const clientHtml = formatBrandedEmail(
    'Staffing Requirement Intake Confirmation',
    `
    <span class="badge">${industryLabel}</span>
    <p>Dear ${data.contact_name},</p>
    <p>Thank you for contacting USAMont. We have logged your staffing inquiry for <strong>${data.org_name}</strong>.</p>
    <div class="card">
      <p style="margin: 0 0 10px 0; font-weight: 700; color: #012150;">Intake Reference: ${refCode}</p>
      <p style="margin: 0 0 8px 0; font-weight: 600;">Requested Roles:</p>
      <ul style="margin: 0; padding-left: 20px;">
        ${positionsSummary}
      </ul>
      ${data.expected_start_date ? `<p style="margin: 12px 0 0 0;"><strong>Target Start Date:</strong> ${data.expected_start_date}</p>` : ''}
      ${data.end_date ? `<p style="margin: 4px 0 0 0;"><strong>Target End Date:</strong> ${data.end_date}</p>` : ''}
      ${data.hours_per_week ? `<p style="margin: 4px 0 0 0;"><strong>Hours per Week:</strong> ${data.hours_per_week}</p>` : ''}
      ${data.hours_per_day ? `<p style="margin: 4px 0 0 0;"><strong>Hours per Day:</strong> ${data.hours_per_day}</p>` : ''}
      ${data.site_zip_code ? `<p style="margin: 4px 0 0 0;"><strong>Work Site Zip:</strong> ${data.site_zip_code}</p>` : ''}
    </div>
    <p>Our coordination desk at info@usamont.com is reviewing your specifications and will respond within 1–2 business days.</p>
    <p>Sincerely,<br><strong>USAMont Client Services Team</strong></p>
    `
  );

  const internalHtml = formatBrandedEmail(
    `NEW STAFFING REQUEST: ${data.org_name}`,
    `
    <span class="badge">${industryLabel} INTAKE</span>
    <div class="card">
      <p style="margin: 0 0 8px 0;"><strong>Reference ID:</strong> ${refCode}</p>
      <p style="margin: 0 0 8px 0;"><strong>Organization:</strong> ${data.org_name} (${data.org_type || 'Facility'})</p>
      <p style="margin: 0 0 8px 0;"><strong>Location:</strong> ${data.city ? `${data.city}, ` : ''}${data.state || ''} • Zip: ${data.site_zip_code || 'N/A'}</p>
      <p style="margin: 0 0 8px 0;"><strong>Contact:</strong> ${data.contact_name} (${data.job_title || 'Admin'})</p>
      <p style="margin: 0 0 8px 0;"><strong>Email / Phone:</strong> ${data.email} / ${data.phone || 'N/A'}</p>
      <p style="margin: 12px 0 6px 0; font-weight: 700;">Requested Positions:</p>
      <ul style="margin: 0; padding-left: 20px;">
        ${positionsSummary}
      </ul>
    </div>
    <p><a href="https://usamont.com/admin/" class="btn">Review in Admin CRM</a></p>
    `
  );

  const emailResults = await Promise.allSettled([
    sendTransactionalEmail({
      to: data.email,
      subject: `Staffing Request Received (${refCode}) — USAMont`,
      html: clientHtml,
      templateName: 'client_staffing_confirmation',
      metadata: { refCode, org: data.org_name }
    }),
    sendTransactionalEmail({
      to: unifiedInboxEmail,
      subject: `[USAMont Staffing Request] ${data.org_name} (${refCode})`,
      html: internalHtml,
      replyTo: data.email,
      templateName: 'staffing_internal_alert',
      metadata: { refCode, org: data.org_name, industry: data.industry }
    })
  ]);

  return buildDispatchSummary(web3Result, emailResults);
}

/**
 * Triggers Candidate Application Confirmation & Unified Alert to info@usamont.com
 */
export async function sendApplicationNotifications(data: {
  candidate_name: string;
  email: string;
  phone?: string;
  job_title: string;
  reference_code: string;
  industry?: Industry;
  current_state?: string;
  tax_preference?: string;
  licenses_held?: string;
  certifications_held?: string;
  years_of_experience?: string;
  resume_file_name?: string;
  resume_signed_url?: string | null;
}) {
  const web3Result = await dispatchToWeb3Forms(
    {
      subject: `[USAMont Job Application - ${data.reference_code}] ${data.candidate_name} - ${data.job_title}`,
      replyto: data.email,
      name: data.candidate_name,
      email: data.email,
      'Application Reference': data.reference_code,
      'Candidate Name': data.candidate_name,
      'Candidate Email': data.email,
      'Candidate Phone': data.phone || 'N/A',
      'Position Applied': data.job_title,
      'Industry Vertical': data.industry || 'General',
      'Location / State': data.current_state || 'N/A',
      'Tax / Payroll Preference': data.tax_preference || 'W-2 Direct Payroll',
      'Licenses Held': data.licenses_held || 'None specified',
      Certifications: data.certifications_held || 'None specified',
      'Experience Level': data.years_of_experience || 'N/A',
      'Resume File Name': data.resume_file_name || 'Not uploaded',
      'Resume Storage Status': data.resume_signed_url
        ? 'Uploaded to private storage (viewable by authorized CRM staff)'
        : data.resume_file_name
          ? 'Uploaded metadata logged'
          : 'No file attached'
    },
    'candidate_application_web3forms'
  );

  const candidateHtml = formatBrandedEmail(
    'Application Received',
    `
    <span class="badge">Reference: ${data.reference_code}</span>
    <p>Dear ${data.candidate_name},</p>
    <p>Thank you for applying for <strong>${data.job_title}</strong> with USAMont.</p>
    <div class="card">
      <p style="margin: 0 0 8px 0;"><strong>Position:</strong> ${data.job_title}</p>
      <p style="margin: 0 0 8px 0;"><strong>Reference Code:</strong> ${data.reference_code}</p>
      <p style="margin: 0;"><strong>Status:</strong> Under Review</p>
    </div>
    <p>Our recruitment team will review your qualifications and reach out if your background aligns with current client requirements.</p>
    <p>Warm regards,<br><strong>USAMont Recruitment Team</strong></p>
    `
  );

  const internalHtml = formatBrandedEmail(
    `NEW APPLICATION: ${data.job_title}`,
    `
    <span class="badge">${data.reference_code}</span>
    <div class="card">
      <p style="margin: 0 0 8px 0;"><strong>Candidate:</strong> ${data.candidate_name}</p>
      <p style="margin: 0 0 8px 0;"><strong>Email / Phone:</strong> ${data.email} / ${data.phone || 'N/A'}</p>
      <p style="margin: 0 0 8px 0;"><strong>State:</strong> ${data.current_state || 'N/A'}</p>
      <p style="margin: 0 0 8px 0;"><strong>Payroll Model:</strong> ${data.tax_preference || 'W-2 Direct Payroll'}</p>
      <p style="margin: 0 0 8px 0;"><strong>Licenses:</strong> ${data.licenses_held || 'None specified'}</p>
      <p style="margin: 0;"><strong>Resume File:</strong> ${data.resume_file_name || 'Not uploaded'}</p>
    </div>
    <p><a href="https://usamont.com/admin/" class="btn">Review in Admin CRM</a></p>
    `
  );

  const emailResults = await Promise.allSettled([
    sendTransactionalEmail({
      to: data.email,
      subject: `Application Received: ${data.job_title} (${data.reference_code})`,
      html: candidateHtml,
      templateName: 'candidate_application_confirmation',
      metadata: { referenceCode: data.reference_code }
    }),
    sendTransactionalEmail({
      to: unifiedInboxEmail,
      subject: `[USAMont Job Application - ${data.reference_code}] ${data.candidate_name}`,
      html: internalHtml,
      replyTo: data.email,
      templateName: 'candidate_recruiter_alert',
      metadata: { referenceCode: data.reference_code }
    })
  ]);

  return buildDispatchSummary(web3Result, emailResults);
}

/**
 * Triggers Contact Form Confirmation & Unified Alert to info@usamont.com
 */
export async function sendContactFormNotifications(data: {
  name: string;
  email: string;
  phone?: string;
  organization?: string;
  industry?: string;
  subject?: string;
  message: string;
  referenceId?: string;
}) {
  const refCode = data.referenceId || `CNT-${Date.now().toString().slice(-6)}`;

  const web3Result = await dispatchToWeb3Forms(
    {
      subject: `[USAMont Contact] ${data.name} - ${data.subject || 'General Inquiry'} (${refCode})`,
      replyto: data.email,
      name: data.name,
      email: data.email,
      'Reference ID': refCode,
      'Full Name': data.name,
      'Email Address': data.email,
      'Phone Number': data.phone || 'N/A',
      'Organization / District': data.organization || 'Not provided',
      'Industry Category': data.industry || 'General',
      'Inquiry Topic': data.subject || 'General Inquiry',
      Message: data.message
    },
    'contact_web3forms'
  );

  const userHtml = formatBrandedEmail(
    'We Received Your Message',
    `
    <span class="badge">Reference: ${refCode}</span>
    <p>Dear ${data.name},</p>
    <p>Thank you for contacting USAMont. Our team has received your inquiry regarding <strong>${data.subject || 'workforce solutions'}</strong> and will follow up within one business day.</p>
    <p>Warm regards,<br><strong>USAMont Coordination Desk</strong></p>
    `
  );

  const internalHtml = formatBrandedEmail(
    `NEW WEBSITE MESSAGE: ${data.name}`,
    `
    <span class="badge">${(data.industry || 'General').toUpperCase()} INQUIRY</span>
    <div class="card">
      <p style="margin: 0 0 6px 0;"><strong>Name:</strong> ${data.name}</p>
      <p style="margin: 0 0 6px 0;"><strong>Email:</strong> ${data.email}</p>
      ${data.phone ? `<p style="margin: 0 0 6px 0;"><strong>Phone:</strong> ${data.phone}</p>` : ''}
      <p style="margin: 0 0 6px 0;"><strong>Organization:</strong> ${data.organization || 'None'}</p>
      <p style="margin: 0 0 6px 0;"><strong>Topic:</strong> ${data.subject || 'General Inquiry'}</p>
      <p style="margin: 12px 0 4px 0; font-weight: 700;">Message:</p>
      <p style="margin: 0; background: #FFFFFF; padding: 12px; border-radius: 8px; border: 1px solid #E2E8F0;">${data.message}</p>
    </div>
    `
  );

  const emailResults = await Promise.allSettled([
    sendTransactionalEmail({
      to: data.email,
      subject: `Inquiry Received (${refCode}) — USAMont`,
      html: userHtml,
      templateName: 'contact_user_receipt',
      metadata: { refCode }
    }),
    sendTransactionalEmail({
      to: unifiedInboxEmail,
      subject: `[USAMont Contact] ${data.name} (${refCode})`,
      html: internalHtml,
      replyTo: data.email,
      templateName: 'contact_internal_alert',
      metadata: { refCode, name: data.name }
    })
  ]);

  return buildDispatchSummary(web3Result, emailResults);
}
