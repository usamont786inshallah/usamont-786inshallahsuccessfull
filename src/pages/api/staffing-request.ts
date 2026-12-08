import type { APIRoute } from 'astro';
import { supabaseAdmin, mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';
import { sendStaffingRequestNotifications } from '@/lib/email';
import {
  sanitizeText,
  isValidEmail,
  verifyArithmeticSecurityToken,
  isDuplicateSubmission,
  jsonResponse
} from '@/lib/validation';
import type { Industry } from '@/types';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();

    // Anti-bot honeypot guard
    const honeypot = sanitizeText(body.honeypot || body.website, 100);
    if (honeypot) {
      return jsonResponse({ success: false, error: 'Invalid submission.', message: 'Blocked' }, 400);
    }

    // Arithmetic Security Verification guard
    const security_token = sanitizeText(body.security_token, 200);
    const security_answer = sanitizeText(body.security_answer, 20);
    if (!security_token || !verifyArithmeticSecurityToken(security_token, security_answer)) {
      return jsonResponse(
        {
          success: false,
          error: 'Security arithmetic verification failed. Please check your answer.',
          message: 'Verification failed'
        },
        400
      );
    }

    // Required 3 fields: Contact Person Name, Organization Name, Organization Email
    const contact_name = sanitizeText(body.contact_name, 120);
    const org_name = sanitizeText(body.organization_name || body.org_name, 160);
    const email = sanitizeText(body.email || body.contact_email, 254).toLowerCase();

    if (!contact_name || !org_name || !isValidEmail(email)) {
      return jsonResponse(
        {
          success: false,
          error: 'Please provide contact person name, organization name, and a valid organization email address.',
          message: 'Validation error'
        },
        400
      );
    }

    // Required Privacy Policy & Terms Consent
    const privacy_consent = Boolean(body.privacy_consent);
    const sms_consent = Boolean(body.sms_consent || body.marketing_consent);
    if (!privacy_consent) {
      return jsonResponse(
        {
          success: false,
          error: 'You must acknowledge and accept the Privacy Policy and Terms & Conditions.',
          message: 'Consent required'
        },
        400
      );
    }

    // Silent context / tracking metadata (all optional)
    const industry: Industry | undefined = ['education', 'healthcare', 'light_industrial'].includes(body.industry)
      ? (body.industry as Industry)
      : undefined;
    const source_page = sanitizeText(body.source_page || body.landing_page, 300) || '/';
    const submitted_at = sanitizeText(body.submitted_at, 64) || new Date().toISOString();

    const utm_source = sanitizeText(body.utm_source, 100);
    const utm_medium = sanitizeText(body.utm_medium, 100);
    const utm_campaign = sanitizeText(body.utm_campaign, 100);
    const referrer = sanitizeText(body.referrer, 300);

    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const userAgent = sanitizeText(request.headers.get('user-agent'), 300);

    if (isDuplicateSubmission(`staff:${email}:${org_name}`, 15000)) {
      return jsonResponse(
        {
          success: false,
          error: 'Your staffing request was just submitted. Please wait a moment before resubmitting.',
          message: 'Duplicate request'
        },
        429
      );
    }

    let leadId = `lead-${Date.now()}`;
    let requestId = `REQ-${Date.now().toString().slice(-6)}`;
    let savedToLiveDb = false;

    if (isLiveSupabaseConfigured && supabaseAdmin) {
      try {
        const { data: leadData, error: leadErr } = await supabaseAdmin
          .from('client_leads')
          .insert({
            org_name,
            org_type: '',
            industry: industry || 'education',
            state: '',
            city: '',
            contact_name,
            job_title: '',
            email,
            phone: '',
            status: 'new_inquiry',
            source: 'website_staffing_request',
            utm_source,
            utm_medium,
            utm_campaign,
            landing_page: source_page,
            referrer,
            notes: `Submitted via ${source_page}`
          })
          .select()
          .single();

        if (leadErr) {
          console.warn('[Supabase client_leads insert warning]', leadErr.message);
        }

        if (leadData?.id) {
          leadId = leadData.id;
          savedToLiveDb = true;

          let { data: reqData, error: reqErr } = await supabaseAdmin
            .from('staffing_requests')
            .insert({
              lead_id: leadId,
              organization_name: org_name,
              source_page,
              industry: industry || 'education',
              contact_name,
              email,
              phone: '',
              state: '',
              city: '',
              additional_requirements: `Source Page: ${source_page}`,
              status: 'submitted'
            })
            .select()
            .single();

          // Fallback if live schema has not yet added organization_name / source_page columns
          if (reqErr) {
            const fallbackReq = await supabaseAdmin
              .from('staffing_requests')
              .insert({
                lead_id: leadId,
                industry: industry || 'education',
                contact_name,
                email,
                phone: '',
                state: '',
                city: '',
                additional_requirements: `Organization: ${org_name} | Source Page: ${source_page}`,
                status: 'submitted'
              })
              .select()
              .single();
            reqData = fallbackReq.data;
          }

          if (reqData?.id) {
            requestId = reqData.id;
          }

          await Promise.resolve(
            supabaseAdmin.from('consent_records').insert([
              {
                email,
                phone: '',
                form_type: 'staffing_request',
                consent_type: 'privacy_terms',
                granted: true,
                consent_version: '2026.1',
                ip_address: clientIp,
                user_agent: userAgent
              },
              ...(sms_consent
                ? [
                    {
                      email,
                      phone: '',
                      form_type: 'staffing_request',
                      consent_type: 'sms_marketing' as const,
                      granted: true,
                      consent_version: '2026.1',
                      ip_address: clientIp,
                      user_agent: userAgent
                    }
                  ]
                : [])
            ])
          ).catch(console.warn);

          await Promise.resolve(
            supabaseAdmin.from('activities').insert({
              entity_type: 'lead',
              entity_id: leadId,
              activity_type: 'status_change',
              title: 'New Staffing Inquiry',
              description: `Submitted for ${org_name} via ${source_page}.`
            })
          ).catch(console.warn);
        }
      } catch (dbErr) {
        console.warn('[Supabase Staffing Request Warning - Using resilient store]', dbErr);
      }
    }

    const result = mockDataStore.createLeadAndStaffingRequest({
      contact_name,
      org_name,
      email,
      industry: industry || 'education',
      source_page,
      additional_requirements: `Source Page: ${source_page}`,
      positions: [],
      utm_source,
      utm_medium,
      utm_campaign
    });

    if (!savedToLiveDb) {
      leadId = result.lead.id;
      requestId = result.request.id;
    }

    mockDataStore.saveConsentRecord({
      email,
      phone: '',
      form_type: 'staffing_request',
      consent_type: 'privacy_terms',
      granted: true,
      consent_version: '2026.1',
      ip_address: clientIp,
      user_agent: userAgent
    });

    const notifSummary = await sendStaffingRequestNotifications({
      contact_name,
      org_name,
      email,
      industry,
      source_page,
      submitted_at,
      referenceId: requestId
    });

    return jsonResponse({
      success: true,
      message: 'Staffing inquiry received.',
      referenceCode: requestId,
      leadId,
      requestId,
      emailDelivered: notifSummary.delivered,
      emailProviderStatus: notifSummary.message
    });
  } catch (error: any) {
    console.error('[API staffing-request error]', error);
    return jsonResponse(
      { success: false, error: 'Unable to process staffing request right now. Please try again.', message: 'Server error' },
      500
    );
  }
};
