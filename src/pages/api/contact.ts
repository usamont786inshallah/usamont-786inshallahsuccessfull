import type { APIRoute } from 'astro';
import { supabaseAdmin, mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';
import { sendContactFormNotifications } from '@/lib/email';
import {
  sanitizeText,
  isValidEmail,
  verifyArithmeticSecurityToken,
  isDuplicateSubmission,
  jsonResponse
} from '@/lib/validation';

export const POST: APIRoute = async ({ request, redirect }) => {
  try {
    let name = '';
    let email = '';
    let phone = '';
    let organization = '';
    let industry = 'general';
    let topic = '';
    let message = '';
    let privacyConsent = false;
    let marketingConsent = false;
    let honeypot = '';
    let securityToken = '';
    let securityAnswer = '';

    const contentType = request.headers.get('content-type') || '';
    const isJsonRequest = contentType.includes('application/json');

    if (isJsonRequest) {
      const json = await request.json();
      name = sanitizeText(json.name, 120);
      email = sanitizeText(json.email, 254).toLowerCase();
      phone = sanitizeText(json.phone, 40);
      organization = sanitizeText(json.organization, 160);
      industry = sanitizeText(json.industry, 40) || 'general';
      topic = sanitizeText(json.topic, 120);
      message = sanitizeText(json.message, 3000);
      privacyConsent = Boolean(json.privacy_consent);
      marketingConsent = Boolean(json.marketing_consent);
      honeypot = sanitizeText(json.honeypot, 100);
      securityToken = sanitizeText(json.security_token, 200);
      securityAnswer = sanitizeText(json.security_answer, 20);
    } else {
      const formData = await request.formData();
      name = sanitizeText(formData.get('name'), 120);
      email = sanitizeText(formData.get('email'), 254).toLowerCase();
      phone = sanitizeText(formData.get('phone'), 40);
      organization = sanitizeText(formData.get('organization'), 160);
      industry = sanitizeText(formData.get('industry'), 40) || 'general';
      topic = sanitizeText(formData.get('topic'), 120);
      message = sanitizeText(formData.get('message'), 3000);
      privacyConsent = formData.get('privacy_consent') === 'on' || formData.get('privacy_consent') === 'true';
      marketingConsent = formData.get('marketing_consent') === 'on' || formData.get('marketing_consent') === 'true';
      honeypot = sanitizeText(formData.get('honeypot'), 100);
      securityToken = sanitizeText(formData.get('security_token'), 200);
      securityAnswer = sanitizeText(formData.get('security_answer'), 20);
    }

    if (honeypot) {
      return jsonResponse({ success: false, error: 'Invalid submission.', message: 'Blocked' }, 400);
    }

    if (securityToken && !verifyArithmeticSecurityToken(securityToken, securityAnswer)) {
      return jsonResponse(
        { success: false, error: 'Security arithmetic verification failed. Please check your answer.', message: 'Verification failed' },
        400
      );
    }

    if (!name || !isValidEmail(email) || !message) {
      return jsonResponse(
        { success: false, error: 'Valid name, email address, and message are required.', message: 'Validation error' },
        400
      );
    }

    if (!privacyConsent) {
      return jsonResponse(
        { success: false, error: 'You must agree to the Privacy Policy and Terms & Conditions to submit.', message: 'Consent required' },
        400
      );
    }

    if (isDuplicateSubmission(`contact:${email}:${message.slice(0, 40)}`, 15000)) {
      return jsonResponse(
        { success: false, error: 'Your message was already submitted. Please wait a moment before sending another.', message: 'Duplicate' },
        429
      );
    }

    const referenceId = `CNT-${Date.now().toString().slice(-6)}`;
    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const userAgent = sanitizeText(request.headers.get('user-agent'), 300);

    if (isLiveSupabaseConfigured && supabaseAdmin) {
      try {
        await supabaseAdmin.from('contact_submissions').insert({
          name,
          email,
          phone,
          industry: ['general', 'education', 'healthcare', 'light_industrial'].includes(industry)
            ? industry
            : 'general',
          subject: topic || 'General Inquiry',
          message,
          privacy_consent: privacyConsent,
          marketing_consent: marketingConsent,
          ip_address: clientIp,
          user_agent: userAgent
        });

        await supabaseAdmin.from('consent_records').insert({
          email,
          phone,
          form_type: 'contact',
          consent_type: 'privacy_terms',
          granted: true,
          consent_version: '2026.1',
          ip_address: clientIp,
          user_agent: userAgent
        });

        if (marketingConsent) {
          await supabaseAdmin.from('consent_records').insert({
            email,
            phone,
            form_type: 'contact',
            consent_type: 'sms_marketing',
            granted: true,
            consent_version: '2026.1',
            ip_address: clientIp,
            user_agent: userAgent
          });
        }
      } catch (dbErr) {
        console.warn('[DB Warning saving contact submission]', dbErr);
      }
    }

    mockDataStore.saveContactSubmission({
      name,
      email,
      phone,
      industry: industry as any,
      subject: topic,
      message,
      privacy_consent: privacyConsent,
      marketing_consent: marketingConsent,
      ip_address: clientIp,
      user_agent: userAgent
    });

    const notifSummary = await sendContactFormNotifications({
      name,
      email,
      phone,
      organization,
      industry,
      subject: topic || 'General Inquiry',
      message,
      referenceId
    });

    if (isJsonRequest) {
      return jsonResponse({
        success: true,
        message: 'Inquiry logged successfully.',
        referenceCode: referenceId,
        referenceId,
        emailDelivered: notifSummary.delivered,
        emailProviderStatus: notifSummary.message
      });
    }

    return redirect('/contact/?submitted=true', 302);
  } catch (err: any) {
    console.error('[API contact error]', err);
    return jsonResponse(
      { success: false, error: 'Unable to send message right now. Please try again.', message: 'Server error' },
      500
    );
  }
};
