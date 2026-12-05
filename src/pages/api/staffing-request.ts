import type { APIRoute } from 'astro';
import { supabaseAdmin, mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';
import { sendStaffingRequestNotifications } from '@/lib/email';
import {
  sanitizeText,
  isValidEmail,
  isValidZipCode,
  verifyArithmeticSecurityToken,
  isDuplicateSubmission,
  jsonResponse
} from '@/lib/validation';
import type { Industry } from '@/types';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();

    const honeypot = sanitizeText(body.honeypot, 100);
    if (honeypot) {
      return jsonResponse({ success: false, error: 'Invalid submission.', message: 'Blocked' }, 400);
    }

    const security_token = sanitizeText(body.security_token, 200);
    const security_answer = sanitizeText(body.security_answer, 20);
    if (security_token && !verifyArithmeticSecurityToken(security_token, security_answer)) {
      return jsonResponse(
        { success: false, error: 'Security arithmetic verification failed. Please check your answer.', message: 'Verification failed' },
        400
      );
    }

    const org_name = sanitizeText(body.org_name || body.organization_name, 160);
    const org_type = sanitizeText(body.org_type || body.organization_type, 60) || 'public_district';
    const industry: Industry = (['education', 'healthcare', 'light_industrial'].includes(body.industry)
      ? body.industry
      : 'education') as Industry;

    const state = sanitizeText(body.state, 20) || 'US';
    const city = sanitizeText(body.city, 100);
    const site_zip_code = sanitizeText(body.site_zip_code || body.zip_code || body.zip, 20);
    const contact_name = sanitizeText(body.contact_name, 120) || 'Organization Administrator';
    const job_title = sanitizeText(body.job_title, 120) || 'Administrator';
    const email = sanitizeText(body.email || body.contact_email, 254).toLowerCase();
    const phone = sanitizeText(body.phone || body.contact_phone, 40) || 'Direct follow-up via email';
    const expected_start_date =
      sanitizeText(body.expected_start_date || body.start_date, 30) || new Date().toISOString().split('T')[0];
    const end_date = sanitizeText(body.end_date, 30);
    const hours_per_week = sanitizeText(body.hours_per_week, 80);
    const hours_per_day = sanitizeText(body.hours_per_day, 80);
    const tax_model = sanitizeText(body.tax_model, 120) || 'W-2 & 1099 Flexible';
    const contract_duration = sanitizeText(body.contract_duration, 100) || 'Contract Assignment';
    const work_arrangement = sanitizeText(body.work_arrangement, 100) || 'On-site';
    const schedule_type = sanitizeText(body.schedule_type, 80) || 'Full-time';
    const additional_requirements = sanitizeText(body.additional_requirements || body.notes, 2500);
    const privacy_consent = body.privacy_consent !== undefined ? Boolean(body.privacy_consent) : false;
    const marketing_consent = Boolean(body.marketing_consent);

    const utm_source = sanitizeText(body.utm_source, 100);
    const utm_medium = sanitizeText(body.utm_medium, 100);
    const utm_campaign = sanitizeText(body.utm_campaign, 100);
    const landing_page = sanitizeText(body.landing_page, 300);
    const referrer = sanitizeText(body.referrer, 300);

    if (!org_name || !isValidEmail(email)) {
      return jsonResponse(
        { success: false, error: 'Please provide a valid organization name and work email address.', message: 'Validation error' },
        400
      );
    }

    if (site_zip_code && !isValidZipCode(site_zip_code)) {
      return jsonResponse(
        { success: false, error: 'Please enter a valid 5-digit US site zip code.', message: 'Validation error' },
        400
      );
    }

    if (!privacy_consent) {
      return jsonResponse(
        { success: false, error: 'You must acknowledge and accept the Privacy Policy and Terms & Conditions.', message: 'Consent required' },
        400
      );
    }

    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const userAgent = sanitizeText(request.headers.get('user-agent'), 300);

    if (isDuplicateSubmission(`staff:${email}:${org_name}`, 15000)) {
      return jsonResponse(
        { success: false, error: 'Your staffing request was just submitted. Please wait a moment before resubmitting.', message: 'Duplicate request' },
        429
      );
    }

    const rawPositions = Array.isArray(body.positions) && body.positions.length > 0
      ? body.positions
      : Array.isArray(body.positions_needed) && body.positions_needed.length > 0
        ? body.positions_needed
        : null;

    const defaultCategory =
      industry === 'healthcare' ? 'nursing' : industry === 'light_industrial' ? 'warehouse' : 'special_education';

    const positions = rawPositions
      ? rawPositions.slice(0, 15).map((p: any) => ({
          category: sanitizeText(p.discipline || p.category, 60) || defaultCategory,
          role_title:
            typeof p === 'string'
              ? sanitizeText(p, 160)
              : sanitizeText(p.role_title || p.role_name || p.position_name, 160) || 'Staffing Consultation',
          vacancies_needed: Math.min(Math.max(Number(p?.vacancies_needed || p?.quantity || p?.count || p?.total_positions) || 1, 1), 500),
          credentials_required: sanitizeText(p?.credentials_required || p?.license_required, 300),
          hourly_budget: sanitizeText(p?.hourly_budget || p?.hourly_rate, 120),
          notes: sanitizeText(p?.notes, 500)
        }))
      : [
          {
            category: defaultCategory,
            role_title:
              typeof body.positions_needed === 'string' && body.positions_needed.trim()
                ? sanitizeText(body.positions_needed, 160)
                : 'Workforce Consultation Request',
            vacancies_needed: 1,
            credentials_required: '',
            hourly_budget: '',
            notes: ''
          }
        ];

    const operationalScopeSummary = [
      additional_requirements,
      site_zip_code ? `[Work Site Zip Code]: ${site_zip_code}` : '',
      expected_start_date ? `[Target Start Date]: ${expected_start_date}` : '',
      end_date ? `[Target End Date]: ${end_date}` : '',
      hours_per_week ? `[Hours Per Week]: ${hours_per_week}` : '',
      hours_per_day ? `[Hours Per Day]: ${hours_per_day}` : '',
      tax_model ? `[Payroll Framework]: ${tax_model}` : '',
      ...positions.map(
        (p: any, i: number) =>
          `[Pos #${i + 1}]: ${p.role_title} (${p.vacancies_needed} vac)${p.credentials_required ? ` | License Req: ${p.credentials_required}` : ''}${p.hourly_budget ? ` | Budget: ${p.hourly_budget}` : ''}`
      )
    ]
      .filter(Boolean)
      .join('\n');

    let leadId = `lead-${Date.now()}`;
    let requestId = `REQ-${Date.now().toString().slice(-6)}`;
    let savedToLiveDb = false;

    if (isLiveSupabaseConfigured && supabaseAdmin) {
      try {
        const { data: leadData } = await supabaseAdmin
          .from('client_leads')
          .insert({
            org_name,
            org_type,
            industry,
            state,
            city,
            contact_name,
            job_title,
            email,
            phone,
            status: 'new_inquiry',
            source: 'website_staffing_request',
            utm_source,
            utm_medium,
            utm_campaign,
            landing_page,
            referrer,
            notes: operationalScopeSummary
          })
          .select()
          .single();

        if (leadData?.id) {
          leadId = leadData.id;
          savedToLiveDb = true;

          const { data: reqData } = await supabaseAdmin
            .from('staffing_requests')
            .insert({
              lead_id: leadId,
              industry,
              contact_name,
              email,
              phone,
              state,
              city,
              expected_start_date: expected_start_date || null,
              contract_duration,
              work_arrangement,
              schedule_type,
              additional_requirements: operationalScopeSummary,
              status: 'submitted'
            })
            .select()
            .single();

          if (reqData?.id) {
            requestId = reqData.id;
            const positionsToInsert = positions.map((p: any) => ({
              staffing_request_id: requestId,
              industry,
              category: p.category || defaultCategory,
              role_title: p.role_title,
              vacancies_needed: p.vacancies_needed,
              notes: [
                p.notes,
                p.credentials_required ? `License Req: ${p.credentials_required}` : '',
                p.hourly_budget ? `Budget: ${p.hourly_budget}` : ''
              ]
                .filter(Boolean)
                .join(' | ')
            }));

            await Promise.resolve(
              supabaseAdmin.from('staffing_request_positions').insert(positionsToInsert)
            ).catch(console.warn);
          }

          await Promise.resolve(
            supabaseAdmin
              .from('consent_records')
              .insert([
                {
                  email,
                  phone,
                  form_type: 'staffing_request',
                  consent_type: 'privacy_terms',
                  granted: true,
                  consent_version: '2026.1',
                  ip_address: clientIp,
                  user_agent: userAgent
                },
                ...(marketing_consent
                  ? [
                      {
                        email,
                        phone,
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
              title: `New ${industry.toUpperCase()} Staffing Request`,
              description: `Submitted for ${org_name} with ${positions.length} position(s).`
            })
          ).catch(console.warn);
        }
      } catch (dbErr) {
        console.warn('[Supabase Staffing Request Warning - Using resilient store]', dbErr);
      }
    }

    const result = mockDataStore.createLeadAndStaffingRequest({
      contact_name,
      job_title,
      email,
      phone,
      state,
      city,
      site_zip_code,
      org_name,
      org_type,
      industry,
      expected_start_date,
      end_date,
      hours_per_week,
      hours_per_day,
      contract_duration,
      work_arrangement,
      schedule_type,
      additional_requirements: operationalScopeSummary,
      positions,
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
      phone,
      form_type: 'staffing_request',
      consent_type: 'privacy_terms',
      granted: true,
      consent_version: '2026.1',
      ip_address: clientIp,
      user_agent: userAgent
    });

    const notifSummary = await sendStaffingRequestNotifications({
      contact_name,
      job_title,
      email,
      phone,
      org_name,
      org_type,
      industry,
      state,
      city,
      site_zip_code,
      positions,
      expected_start_date,
      end_date,
      hours_per_week,
      hours_per_day,
      tax_model,
      contract_duration,
      work_arrangement,
      schedule_type,
      notes: operationalScopeSummary,
      referenceId: requestId
    });

    return jsonResponse({
      success: true,
      message: 'Staffing request successfully logged.',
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
