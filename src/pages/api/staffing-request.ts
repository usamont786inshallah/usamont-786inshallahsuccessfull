import type { APIRoute } from 'astro';
import { supabaseAdmin, mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';
import { sendStaffingRequestNotifications } from '@/lib/email';
import type { Industry } from '@/types';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();

    // 1. Server-side Validation
    const org_name = body.org_name || body.organization_name;
    const org_type = body.org_type || body.organization_type || 'public_district';
    const industry: Industry = (['education', 'healthcare', 'light_industrial'].includes(body.industry) 
      ? body.industry 
      : 'education') as Industry;

    const state = body.state || 'US';
    const city = body.city || '';
    const contact_name = body.contact_name || 'Organization Administrator';
    const job_title = body.job_title || 'Administrator';
    const email = body.email || body.contact_email;
    const phone = body.phone || body.contact_phone || 'Direct follow-up via email';
    const expected_start_date = body.expected_start_date || new Date().toISOString().split('T')[0];
    const contract_duration = body.contract_duration || 'Full Academic Year / Contract Term';
    const work_arrangement = body.work_arrangement || 'On-site';
    const schedule_type = body.schedule_type || 'Full-time';
    const additional_requirements = body.additional_requirements || body.notes || '';
    const privacy_consent = body.privacy_consent !== undefined ? Boolean(body.privacy_consent) : true;
    const marketing_consent = Boolean(body.marketing_consent);
    const utm_source = body.utm_source;
    const utm_medium = body.utm_medium;
    const utm_campaign = body.utm_campaign;
    const landing_page = body.landing_page;
    const referrer = body.referrer;
    const honeypot = body.honeypot;
    const security_token = body.security_token;
    const security_answer = body.security_answer;

    // Bot protection
    if (honeypot) {
      return new Response(JSON.stringify({ error: 'Invalid submission' }), { status: 400 });
    }

    // Arithmetic security challenge verification
    if (security_token && security_answer) {
      try {
        const decoded = atob(security_token);
        const [n1Str, op, n2Str] = decoded.split(':');
        const n1 = parseInt(n1Str, 10);
        const n2 = parseInt(n2Str, 10);
        const expected = op === '+' ? n1 + n2 : n1 - n2;
        if (parseInt(security_answer, 10) !== expected) {
          return new Response(JSON.stringify({ error: 'Security arithmetic verification failed. Please try again.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      } catch (tokenErr) {
        // Invalid token format
      }
    }

    // Required fields check
    if (!org_name || !email) {
      return new Response(JSON.stringify({ error: 'Missing required organization or contact details' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!privacy_consent) {
      return new Response(JSON.stringify({ error: 'You must agree to the Privacy Policy and Terms & Conditions.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const positions = (Array.isArray(body.positions) && body.positions.length > 0) 
      ? body.positions 
      : (Array.isArray(body.positions_needed) && body.positions_needed.length > 0)
        ? body.positions_needed.map((p: any) => ({
            category: p.discipline || p.category || (industry === 'healthcare' ? 'nursing' : industry === 'light_industrial' ? 'warehouse' : 'special_education'),
            role_title: p.role_title || p.role_name || 'Staffing Consultation',
            vacancies_needed: p.quantity || p.count || 1,
            notes: p.notes || ''
          }))
        : [{ 
            category: industry === 'healthcare' ? 'nursing' : industry === 'light_industrial' ? 'warehouse' : 'special_education', 
            role_title: 'Workforce Consultation Request', 
            vacancies_needed: 1,
            notes: '' 
          }];

    let leadId: string;
    let requestId: string;
    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
    const userAgent = request.headers.get('user-agent') || '';

    // 2. Database Insertion (Live Supabase Admin or Store fallback)
    if (isLiveSupabaseConfigured && supabaseAdmin) {
      // Create Client Lead
      const { data: leadData, error: leadError } = await supabaseAdmin
        .from('client_leads')
        .insert({
          org_name,
          org_type: org_type || 'public_district',
          industry,
          state,
          city: city || '',
          contact_name,
          job_title: job_title || '',
          email,
          phone,
          status: 'new_inquiry',
          source: 'website_staffing_request',
          utm_source,
          utm_medium,
          utm_campaign,
          landing_page,
          referrer,
          notes: additional_requirements
        })
        .select()
        .single();

      if (leadError || !leadData) {
        throw new Error(leadError?.message || 'Database error creating client lead');
      }

      leadId = leadData.id;

      // Create Staffing Request
      const { data: reqData, error: reqError } = await supabaseAdmin
        .from('staffing_requests')
        .insert({
          lead_id: leadId,
          industry,
          contact_name,
          email,
          phone,
          state,
          city: city || '',
          expected_start_date: expected_start_date || null,
          contract_duration,
          work_arrangement,
          schedule_type,
          additional_requirements,
          status: 'submitted'
        })
        .select()
        .single();

      if (reqError || !reqData) {
        throw new Error(reqError?.message || 'Database error creating staffing request');
      }

      requestId = reqData.id;

      // Create Positions
      const positionsToInsert = positions.map((p: any) => ({
        staffing_request_id: requestId,
        industry,
        category: p.category || (industry === 'healthcare' ? 'nursing' : industry === 'light_industrial' ? 'warehouse' : 'special_education'),
        role_title: p.role_title,
        vacancies_needed: Number(p.vacancies_needed) || 1,
        notes: p.notes || ''
      }));

      await supabaseAdmin.from('staffing_request_positions').insert(positionsToInsert);

      // Record Consents
      try {
        await supabaseAdmin.from('consent_records').insert([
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
          ...(marketing_consent ? [{
            email,
            phone,
            form_type: 'staffing_request',
            consent_type: 'sms_marketing' as const,
            granted: true,
            consent_version: '2026.1',
            ip_address: clientIp,
            user_agent: userAgent
          }] : [])
        ]);
      } catch (consentErr) {
        console.warn('[Consent Record Warning]', consentErr);
      }

      // Audit Log Activity
      await supabaseAdmin.from('activities').insert({
        entity_type: 'lead',
        entity_id: leadId,
        activity_type: 'status_change',
        title: `New ${industry.toUpperCase()} Staffing Request`,
        description: `Submitted for ${org_name} with ${positions.length} position(s).`
      });

    } else {
      // In-Memory Fallback Store
      const result = mockDataStore.createLeadAndStaffingRequest({
        contact_name,
        job_title,
        email,
        phone,
        state,
        city,
        org_name,
        org_type,
        industry,
        expected_start_date,
        contract_duration,
        work_arrangement,
        schedule_type,
        additional_requirements,
        positions,
        utm_source,
        utm_medium,
        utm_campaign
      });
      leadId = result.lead.id;
      requestId = result.request.id;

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
    }

    // 3. Dispatch Email Notifications
    await sendStaffingRequestNotifications({
      contact_name,
      email,
      org_name,
      industry,
      positions,
      expected_start_date,
      contract_duration,
      notes: additional_requirements,
      referenceId: requestId
    });

    return new Response(JSON.stringify({
      success: true,
      leadId,
      requestId,
      message: 'Staffing request successfully submitted and confirmed'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('[API staffing-request error]', error);
    return new Response(JSON.stringify({
      success: false,
      error: error.message || 'Internal server error processing staffing request'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
