import type { APIRoute } from 'astro';
import { supabaseAdmin, mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';
import { sendContactFormNotifications } from '@/lib/email';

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
    if (contentType.includes('application/json')) {
      const json = await request.json();
      name = json.name;
      email = json.email;
      phone = json.phone || '';
      organization = json.organization || '';
      industry = json.industry || 'general';
      topic = json.topic || '';
      message = json.message;
      privacyConsent = Boolean(json.privacy_consent);
      marketingConsent = Boolean(json.marketing_consent);
      honeypot = json.honeypot || '';
      securityToken = json.security_token || '';
      securityAnswer = json.security_answer || '';
    } else {
      const formData = await request.formData();
      name = formData.get('name')?.toString() || '';
      email = formData.get('email')?.toString() || '';
      phone = formData.get('phone')?.toString() || '';
      organization = formData.get('organization')?.toString() || '';
      industry = formData.get('industry')?.toString() || 'general';
      topic = formData.get('topic')?.toString() || '';
      message = formData.get('message')?.toString() || '';
      privacyConsent = formData.get('privacy_consent') === 'on' || formData.get('privacy_consent') === 'true';
      marketingConsent = formData.get('marketing_consent') === 'on' || formData.get('marketing_consent') === 'true';
      honeypot = formData.get('honeypot')?.toString() || '';
      securityToken = formData.get('security_token')?.toString() || '';
      securityAnswer = formData.get('security_answer')?.toString() || '';
    }

    // 1. Bot & Honeypot Protection
    if (honeypot) {
      return new Response(JSON.stringify({ error: 'Spam detected' }), { status: 400 });
    }

    // 2. Validate arithmetic security challenge if provided
    if (securityToken && securityAnswer) {
      try {
        const decoded = atob(securityToken);
        const [n1Str, op, n2Str] = decoded.split(':');
        const n1 = parseInt(n1Str, 10);
        const n2 = parseInt(n2Str, 10);
        const expected = op === '+' ? n1 + n2 : n1 - n2;
        if (parseInt(securityAnswer, 10) !== expected) {
          return new Response(JSON.stringify({ error: 'Security arithmetic verification failed. Please try again.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      } catch (tokenErr) {
        // Invalid token format
      }
    }

    // 3. Required Fields & Privacy Policy Checkbox
    if (!name || !email || !message) {
      return new Response(JSON.stringify({ error: 'Name, email, and message are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!privacyConsent) {
      return new Response(JSON.stringify({ error: 'You must agree to the Privacy Policy and Terms & Conditions to submit.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const referenceId = `CNT-${Date.now().toString().slice(-6)}`;
    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
    const userAgent = request.headers.get('user-agent') || '';

    // 4. Save to Database (Live Supabase or Mock Store)
    if (isLiveSupabaseConfigured && supabaseAdmin) {
      try {
        await supabaseAdmin.from('contact_submissions').insert({
          name,
          email,
          phone,
          industry,
          subject: topic || 'General Inquiry',
          message,
          privacy_consent: privacyConsent,
          marketing_consent: marketingConsent,
          ip_address: clientIp,
          user_agent: userAgent
        });

        // Record Privacy Consent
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

        // Record SMS/Marketing consent if granted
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
        console.warn('[DB Error saving contact submission]', dbErr);
      }
    } else {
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
    }

    // 5. Send Transactional Confirmation & Internal Alerts (Dispatches to info@usamont.com via FormSubmit.co & Resend)
    await sendContactFormNotifications({
      name,
      email,
      phone,
      organization,
      industry,
      subject: topic,
      message,
      referenceId
    });

    if (!contentType.includes('application/json')) {
      return redirect(`/contact/?submitted=true&ref=${referenceId}`);
    }

    return new Response(JSON.stringify({ 
      success: true, 
      referenceId,
      message: 'Your inquiry has been received. Our team will contact you shortly.' 
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    console.error('[API contact error]', err);
    return new Response(JSON.stringify({ error: err.message || 'Server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
