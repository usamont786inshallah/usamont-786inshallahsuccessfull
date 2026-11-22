import type { APIRoute } from 'astro';
import { supabaseAdmin, mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';
import { sendApplicationNotifications } from '@/lib/email';
import type { Industry } from '@/types';

export const POST: APIRoute = async ({ request }) => {
  try {
    const formData = await request.formData();

    const job_id = formData.get('job_id')?.toString() || '';
    const job_title = formData.get('job_title')?.toString() || 'Workforce Position';
    const industry: Industry = (formData.get('industry')?.toString() || 'education') as Industry;
    const full_name = formData.get('full_name')?.toString() || '';
    const email = formData.get('email')?.toString() || '';
    const phone = formData.get('phone')?.toString() || '';
    const current_state = formData.get('current_state')?.toString() || '';
    const preferred_work_location = formData.get('preferred_work_location')?.toString() || '';
    const category = formData.get('category')?.toString() || 'special_education';
    const primary_role = formData.get('primary_role')?.toString() || job_title;
    const years_of_experience = formData.get('years_of_experience')?.toString() || '';
    const highest_education = formData.get('highest_education')?.toString() || '';
    const licenses_held = formData.get('licenses_held')?.toString() || '';
    const certifications_held = formData.get('certifications_held')?.toString() || '';
    const availability_date = formData.get('availability_date')?.toString() || '';
    const linkedin_url = formData.get('linkedin_url')?.toString() || '';
    const cover_letter = formData.get('cover_letter')?.toString() || '';
    const privacyConsent = formData.get('privacy_consent') === 'on' || formData.get('privacy_consent') === 'true';
    const marketingConsent = formData.get('marketing_consent') === 'on' || formData.get('marketing_consent') === 'true';
    const honeypot = formData.get('honeypot')?.toString() || '';
    const security_token = formData.get('security_token')?.toString() || '';
    const security_answer = formData.get('security_answer')?.toString() || '';
    const resumeFile = formData.get('resume') as File | null;

    if (honeypot) {
      return new Response(JSON.stringify({ error: 'Spam detected' }), { status: 400 });
    }

    if (security_token && security_answer) {
      try {
        const decoded = atob(security_token);
        const [n1Str, op, n2Str] = decoded.split(':');
        const n1 = parseInt(n1Str, 10);
        const n2 = parseInt(n2Str, 10);
        const expected = op === '+' ? n1 + n2 : n1 - n2;
        if (parseInt(security_answer, 10) !== expected) {
          return new Response(JSON.stringify({ error: 'Security arithmetic challenge failed. Please try again.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      } catch (tokenErr) {
        // Continue
      }
    }

    if (!full_name || !email || !phone || !current_state) {
      return new Response(JSON.stringify({ error: 'Missing required candidate information' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!privacyConsent) {
      return new Response(JSON.stringify({ error: 'You must accept the Privacy Policy and Terms & Conditions.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let resume_file_name = '';
    let resume_file_path = '';

    // Handle File if present
    if (resumeFile && typeof resumeFile.name === 'string' && resumeFile.size > 0) {
      const allowedExts = ['pdf', 'doc', 'docx'];
      const ext = resumeFile.name.split('.').pop()?.toLowerCase() || '';
      if (!allowedExts.includes(ext)) {
        return new Response(JSON.stringify({ error: 'Invalid resume file type. Allowed: PDF, DOC, DOCX' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Max 5MB
      if (resumeFile.size > 5 * 1024 * 1024) {
        return new Response(JSON.stringify({ error: 'Resume file size exceeds 5MB limit' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      resume_file_name = resumeFile.name;
      const cleanFileName = `${Date.now()}-${resumeFile.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      resume_file_path = `resumes/${cleanFileName}`;

      if (isLiveSupabaseConfigured && supabaseAdmin) {
        try {
          const bucket = import.meta.env.SUPABASE_STORAGE_BUCKET_RESUMES || 'candidate-resumes';
          const fileBuffer = await resumeFile.arrayBuffer();
          await supabaseAdmin.storage.from(bucket).upload(cleanFileName, fileBuffer, {
            contentType: resumeFile.type,
            upsert: false
          });
        } catch (storageErr) {
          console.warn('[Storage Upload Warning] Continuing with record creation:', storageErr);
        }
      }
    }

    let reference_code = '';
    let candidate_id = '';
    let application_id = '';
    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
    const userAgent = request.headers.get('user-agent') || '';

    if (isLiveSupabaseConfigured && supabaseAdmin) {
      const { data: existingCand } = await supabaseAdmin
        .from('candidates')
        .select('id')
        .eq('email', email)
        .maybeSingle();

      if (existingCand) {
        candidate_id = existingCand.id;
        await supabaseAdmin.from('candidates').update({
          full_name,
          phone,
          industry,
          current_state,
          preferred_work_location,
          primary_role,
          years_of_experience,
          highest_education,
          licenses_held,
          certifications_held,
          availability_date: availability_date || null,
          linkedin_url,
          notes: cover_letter
        }).eq('id', candidate_id);
      } else {
        const { data: newCand, error: candErr } = await supabaseAdmin
          .from('candidates')
          .insert({
            full_name,
            email,
            phone,
            industry,
            current_state,
            preferred_work_location,
            category,
            primary_role,
            years_of_experience,
            highest_education,
            licenses_held,
            certifications_held,
            availability_date: availability_date || null,
            linkedin_url,
            notes: cover_letter,
            status: 'new_application'
          })
          .select()
          .single();

        if (candErr || !newCand) {
          throw new Error(candErr?.message || 'Database error creating candidate record');
        }
        candidate_id = newCand.id;
      }

      if (resume_file_name) {
        await supabaseAdmin.from('candidate_documents').insert({
          candidate_id,
          document_type: 'resume',
          file_name: resume_file_name,
          file_path: resume_file_path,
          file_size: resumeFile ? resumeFile.size : 0,
          mime_type: resumeFile ? resumeFile.type : 'application/pdf',
          uploaded_by_candidate: true
        });
      }

      const refNum = Math.floor(1000 + Math.random() * 9000);
      reference_code = `USAM-${new Date().getFullYear()}-${refNum}`;

      const { data: appData, error: appErr } = await supabaseAdmin
        .from('applications')
        .insert({
          job_id: job_id || null,
          candidate_id,
          reference_code,
          status: 'submitted',
          cover_letter,
          source: 'website_application'
        })
        .select()
        .single();

      if (appErr || !appData) {
        throw new Error(appErr?.message || 'Database error creating application record');
      }
      application_id = appData.id;

      // Consent tracking
      try {
        await supabaseAdmin.from('consent_records').insert([
          {
            email,
            phone,
            form_type: 'job_application',
            consent_type: 'privacy_terms',
            granted: true,
            consent_version: '2026.1',
            ip_address: clientIp,
            user_agent: userAgent
          },
          ...(marketingConsent ? [{
            email,
            phone,
            form_type: 'job_application',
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

      await supabaseAdmin.from('activities').insert({
        entity_type: 'candidate',
        entity_id: candidate_id,
        activity_type: 'status_change',
        title: `New Candidate Application (${industry})`,
        description: `Applied for ${job_title} (Ref: ${reference_code})`
      });

    } else {
      const result = mockDataStore.createCandidateAndApplication({
        job_id,
        full_name,
        email,
        phone,
        current_state,
        preferred_work_location,
        category,
        primary_role,
        years_of_experience,
        highest_education,
        licenses_held,
        certifications_held,
        availability_date,
        linkedin_url,
        cover_letter,
        resume_file_name,
        resume_file_path
      });
      reference_code = result.application.reference_code;
      candidate_id = result.candidate.id;
      application_id = result.application.id;

      mockDataStore.saveConsentRecord({
        email,
        phone,
        form_type: 'job_application',
        consent_type: 'privacy_terms',
        granted: true,
        consent_version: '2026.1',
        ip_address: clientIp,
        user_agent: userAgent
      });
    }

    // Dispatch Email Notifications (Dispatches to info@usamont.com via FormSubmit.co & Resend)
    await sendApplicationNotifications({
      candidate_name: full_name,
      email,
      phone,
      job_title,
      reference_code,
      industry,
      current_state,
      licenses_held,
      certifications_held,
      years_of_experience
    });

    return new Response(JSON.stringify({
      success: true,
      reference_code,
      candidate_id,
      application_id,
      message: 'Application successfully received'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    console.error('[API apply error]', err);
    return new Response(JSON.stringify({
      success: false,
      error: err.message || 'Server error processing candidate application'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
