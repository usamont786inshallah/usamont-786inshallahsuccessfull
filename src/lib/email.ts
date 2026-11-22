import { supabaseAdmin, isLiveSupabaseConfigured } from '@/lib/supabase';
import type { Industry } from '@/types';

const resendApiKey = import.meta.env.RESEND_API_KEY || '';
const emailFrom = import.meta.env.EMAIL_FROM || 'USAMont Staffing <notifications@usamont.com>';
const salesEmail = import.meta.env.SALES_NOTIFICATION_EMAIL || 'staffing@usamont.com';
const recruitmentEmail = import.meta.env.RECRUITMENT_NOTIFICATION_EMAIL || 'careers@usamont.com';
const educationEmail = import.meta.env.EDUCATION_NOTIFICATION_EMAIL || 'education@usamont.com';
const healthcareEmail = import.meta.env.HEALTHCARE_NOTIFICATION_EMAIL || 'healthcare@usamont.com';
const industrialEmail = import.meta.env.INDUSTRIAL_NOTIFICATION_EMAIL || 'industrial@usamont.com';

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
 * Sends a transactional email using Resend API if configured,
 * otherwise logs the complete email content safely for development auditing.
 */
export async function sendTransactionalEmail(payload: EmailPayload): Promise<EmailResult> {
  const templateName = payload.templateName || 'general_notification';

  if (resendApiKey && resendApiKey.startsWith('re_')) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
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
        await logEmailDelivery(payload.to, payload.subject, templateName, 'sent', undefined, { resendId: data.id, ...payload.metadata });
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

  // Graceful development mode simulation
  console.log('----------------------------------------------------');
  console.log(`[DEV TRANSACTIONAL EMAIL SIMULATION]`);
  console.log(`To: ${payload.to}`);
  console.log(`Subject: ${payload.subject}`);
  console.log(`Template: ${templateName}`);
  console.log(`From: ${emailFrom}`);
  console.log('----------------------------------------------------');

  await logEmailDelivery(payload.to, payload.subject, templateName, 'sent', undefined, { simulated: true, ...payload.metadata });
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
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #FBFAF8; color: #1E293B; margin: 0; padding: 24px; }
    .container { max-width: 620px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(1, 33, 80, 0.05); }
    .header { background: #012150; padding: 24px 32px; text-align: left; }
    .content { padding: 36px 32px; font-size: 15px; line-height: 1.6; color: #334155; }
    .card { background: #FBFAF8; border: 1px solid #E2E8F0; border-radius: 12px; padding: 20px; margin: 24px 0; }
    .badge { display: inline-block; padding: 4px 10px; background: #FDF2F2; color: #BC0605; font-size: 11px; font-weight: 700; text-transform: uppercase; border-radius: 6px; letter-spacing: 0.5px; }
    .btn { display: inline-block; padding: 12px 24px; background: #BC0605; color: #FFFFFF !important; font-weight: 700; font-size: 14px; text-decoration: none; border-radius: 10px; margin-top: 12px; }
    .footer { padding: 24px 32px; background: #F8FAFC; border-top: 1px solid #E2E8F0; font-size: 12px; color: #64748B; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="https://usamont.com/images/logo-white.png" alt="USAMont Talent & Workforce Solutions" height="38" style="display:block; height:38px; max-height:38px; width:auto; border:0;" />
    </div>
    <div class="content">
      <h2 style="color: #012150; margin-top: 0; font-size: 22px; font-weight: 700;">${title}</h2>
      ${bodyContent}
    </div>
    <div class="footer">
      <p style="margin: 0 0 6px 0; font-weight: 600; color: #012150;">USAMont — Talent & Workforce Solutions</p>
      <p style="margin: 0 0 6px 0;">Education • Healthcare • Light Industrial Staffing</p>
      <p style="margin: 0;">&copy; ${new Date().getFullYear()} USAMont LLC. All rights reserved. Confidential transmission.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Triggers Client Staffing Confirmation & Department-Specific Internal Alert
 */
export async function sendStaffingRequestNotifications(data: {
  contact_name: string;
  email: string;
  org_name: string;
  industry?: Industry;
  positions: { role_title: string; vacancies_needed: number; category?: string }[];
  expected_start_date?: string;
  contract_duration?: string;
  notes?: string;
  referenceId?: string;
}) {
  const refCode = data.referenceId || `REQ-${Date.now().toString().slice(-6)}`;
  const industryLabel = data.industry === 'healthcare' 
    ? 'Healthcare Staffing' 
    : data.industry === 'light_industrial' 
      ? 'Light Industrial Staffing' 
      : 'Education Staffing';

  // Determine internal team recipient based on industry division
  const internalRecipient = data.industry === 'healthcare'
    ? healthcareEmail
    : data.industry === 'light_industrial'
      ? industrialEmail
      : educationEmail;

  const positionsSummary = data.positions
    .map(p => `<li><strong>${p.role_title}</strong>: ${p.vacancies_needed} position(s)</li>`)
    .join('');

  // 1. Client Employer Confirmation
  const clientHtml = formatBrandedEmail(
    'Staffing Requirement Intake Confirmation',
    `
    <span class="badge">${industryLabel}</span>
    <p>Dear ${data.contact_name},</p>
    <p>Thank you for partnering with USAMont. We have successfully logged your staffing requirement for <strong>${data.org_name}</strong>.</p>
    
    <div class="card">
      <p style="margin: 0 0 10px 0; font-weight: 700; color: #012150;">Intake Reference: ${refCode}</p>
      <p style="margin: 0 0 8px 0; font-weight: 600;">Requested Roles:</p>
      <ul style="margin: 0; padding-left: 20px;">
        ${positionsSummary}
      </ul>
      ${data.expected_start_date ? `<p style="margin: 12px 0 0 0;"><strong>Target Start Date:</strong> ${data.expected_start_date}</p>` : ''}
      ${data.contract_duration ? `<p style="margin: 4px 0 0 0;"><strong>Contract Model:</strong> ${data.contract_duration}</p>` : ''}
    </div>

    <p>Our designated ${industryLabel} team is actively reviewing your criteria and state-specific credential requirements. A regional workforce coordinator will reach out within 24 business hours to confirm candidate availability and compliance handoff.</p>
    
    <p>Sincerely,<br><strong>USAMont Client Services Team</strong></p>
    `
  );

  // 2. Internal Sales / Recruitment Desk Alert
  const internalHtml = formatBrandedEmail(
    `NEW STAFFING REQUEST: ${data.org_name}`,
    `
    <span class="badge">${industryLabel} INTAKE</span>
    <p>A new workforce staffing requirement has been submitted through the portal:</p>
    <div class="card">
      <p style="margin: 0 0 8px 0;"><strong>Reference ID:</strong> ${refCode}</p>
      <p style="margin: 0 0 8px 0;"><strong>Industry:</strong> ${industryLabel}</p>
      <p style="margin: 0 0 8px 0;"><strong>Organization:</strong> ${data.org_name}</p>
      <p style="margin: 0 0 8px 0;"><strong>Primary Contact:</strong> ${data.contact_name} (${data.email})</p>
      <p style="margin: 12px 0 6px 0; font-weight: 700;">Open Positions:</p>
      <ul style="margin: 0; padding-left: 20px;">${positionsSummary}</ul>
      ${data.notes ? `<p style="margin: 12px 0 0 0;"><strong>Notes:</strong> ${data.notes}</p>` : ''}
    </div>
    <p><a href="https://usamont.com/admin/" class="btn">Open Staffing Intake in CRM</a></p>
    `
  );

  return Promise.allSettled([
    sendTransactionalEmail({
      to: data.email,
      subject: `Staffing Requirement Confirmed (${refCode}) — USAMont`,
      html: clientHtml,
      templateName: 'staffing_request_client_confirmation',
      metadata: { refCode, org_name: data.org_name, industry: data.industry }
    }),
    sendTransactionalEmail({
      to: internalRecipient,
      subject: `[${industryLabel.toUpperCase()} LEAD] New Request from ${data.org_name}`,
      html: internalHtml,
      replyTo: data.email,
      templateName: 'staffing_request_internal_alert',
      metadata: { refCode, org_name: data.org_name, industry: data.industry }
    })
  ]);
}

/**
 * Triggers Candidate Application Receipt & Recruiter Alert
 */
export async function sendApplicationNotifications(data: {
  candidate_name: string;
  email: string;
  job_title: string;
  reference_code: string;
  industry?: Industry;
}) {
  const candidateHtml = formatBrandedEmail(
    'Application Received — USAMont Workforce',
    `
    <span class="badge">Application Confirmed</span>
    <p>Dear ${data.candidate_name},</p>
    <p>Thank you for submitting your application for the <strong>${data.job_title}</strong> position with USAMont.</p>
    
    <div class="card">
      <p style="margin: 0;"><strong>Application Reference:</strong> <code style="background:#F0F4FA; color: #012150; padding: 4px 8px; border-radius: 6px; font-weight: 700;">${data.reference_code}</code></p>
      <p style="margin: 10px 0 0 0;"><strong>Position:</strong> ${data.job_title}</p>
    </div>

    <p>Our recruitment coordinators are reviewing your professional profile, licenses, and experience. If your background aligns with our immediate client requirements, a talent specialist will contact you to discuss scheduling and assignment terms.</p>
    
    <p>Warm regards,<br><strong>USAMont Recruitment Operations</strong></p>
    `
  );

  const recruiterHtml = formatBrandedEmail(
    'NEW CANDIDATE APPLICATION',
    `
    <span class="badge">NEW CANDIDATE</span>
    <p>A new candidate has applied for <strong>${data.job_title}</strong>:</p>
    <div class="card">
      <p style="margin: 0 0 6px 0;"><strong>Candidate:</strong> ${data.candidate_name}</p>
      <p style="margin: 0 0 6px 0;"><strong>Email:</strong> ${data.email}</p>
      <p style="margin: 0 0 6px 0;"><strong>Position:</strong> ${data.job_title}</p>
      <p style="margin: 0;"><strong>Reference:</strong> ${data.reference_code}</p>
    </div>
    <p><a href="https://usamont.com/admin/" class="btn">View Candidate in CRM</a></p>
    `
  );

  return Promise.allSettled([
    sendTransactionalEmail({
      to: data.email,
      subject: `Application Confirmed: ${data.job_title} (${data.reference_code})`,
      html: candidateHtml,
      templateName: 'candidate_application_confirmation',
      metadata: { refCode: data.reference_code, job: data.job_title }
    }),
    sendTransactionalEmail({
      to: recruitmentEmail,
      subject: `[CANDIDATE ALERT] Application for ${data.job_title} - ${data.candidate_name}`,
      html: recruiterHtml,
      replyTo: data.email,
      templateName: 'candidate_recruiter_alert',
      metadata: { refCode: data.reference_code, candidate: data.candidate_name }
    })
  ]);
}

/**
 * Triggers General Contact Form Notifications
 */
export async function sendContactFormNotifications(data: {
  name: string;
  email: string;
  phone?: string;
  industry?: string;
  subject?: string;
  message: string;
  referenceId?: string;
}) {
  const refCode = data.referenceId || `CNT-${Date.now().toString().slice(-6)}`;

  const userHtml = formatBrandedEmail(
    'We Have Received Your Message',
    `
    <p>Dear ${data.name},</p>
    <p>Thank you for reaching out to USAMont. We have received your inquiry regarding <strong>${data.subject || 'Workforce Solutions'}</strong>.</p>
    <div class="card">
      <p style="margin: 0 0 8px 0;"><strong>Inquiry Reference:</strong> ${refCode}</p>
      <p style="margin: 0;"><strong>Message Summary:</strong></p>
      <p style="margin: 6px 0 0 0; font-style: italic; color: #475569;">"${data.message.slice(0, 200)}${data.message.length > 200 ? '...' : ''}"</p>
    </div>
    <p>A representative from our team will review your inquiry and follow up within one business day.</p>
    <p>Warm regards,<br><strong>USAMont Communications Team</strong></p>
    `
  );

  const internalHtml = formatBrandedEmail(
    'NEW GENERAL INQUIRY',
    `
    <span class="badge">${(data.industry || 'General').toUpperCase()} INQUIRY</span>
    <p>A new general message has been received from the website contact form:</p>
    <div class="card">
      <p style="margin: 0 0 6px 0;"><strong>Name:</strong> ${data.name}</p>
      <p style="margin: 0 0 6px 0;"><strong>Email:</strong> ${data.email}</p>
      ${data.phone ? `<p style="margin: 0 0 6px 0;"><strong>Phone:</strong> ${data.phone}</p>` : ''}
      <p style="margin: 0 0 6px 0;"><strong>Industry:</strong> ${data.industry || 'General'}</p>
      <p style="margin: 0 0 6px 0;"><strong>Subject:</strong> ${data.subject || 'None'}</p>
      <p style="margin: 12px 0 4px 0; font-weight: 700;">Message Content:</p>
      <p style="margin: 0; background: #FFFFFF; padding: 12px; border-radius: 8px; border: 1px solid #E2E8F0;">${data.message}</p>
    </div>
    <p><a href="https://usamont.com/admin/" class="btn">View in CRM</a></p>
    `
  );

  return Promise.allSettled([
    sendTransactionalEmail({
      to: data.email,
      subject: `Inquiry Received (${refCode}) — USAMont`,
      html: userHtml,
      templateName: 'contact_user_receipt',
      metadata: { refCode }
    }),
    sendTransactionalEmail({
      to: salesEmail,
      subject: `[INQUIRY ALERT] New Message from ${data.name} (${data.industry || 'General'})`,
      html: internalHtml,
      replyTo: data.email,
      templateName: 'contact_internal_alert',
      metadata: { refCode, name: data.name }
    })
  ]);
}
