import type { APIRoute } from 'astro';
import { supabaseAdmin, mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';
import { sendApplicationNotifications } from '@/lib/email';
import { createSignedResumeUrl } from '@/lib/auth';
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
    const formData = await request.formData();

    const honeypot = sanitizeText(formData.get('honeypot'), 100);
    if (honeypot) {
      return jsonResponse({ success: false, error: 'Invalid submission.', message: 'Blocked' }, 400);
    }

    const security_token = sanitizeText(formData.get('security_token'), 200);
    const security_answer = sanitizeText(formData.get('security_answer'), 20);
    if (security_token && !verifyArithmeticSecurityToken(security_token, security_answer)) {
      return jsonResponse(
        { success: false, error: 'Security arithmetic verification failed. Please check your answer.', message: 'Verification failed' },
        400
      );
    }

    const job_id = sanitizeText(formData.get('job_id'), 80);
    const job_title = sanitizeText(formData.get('job_title'), 160) || 'Workforce Position';
    const industryRaw = sanitizeText(formData.get('industry'), 40);
    const industry: Industry = (['education', 'healthcare', 'light_industrial'].includes(industryRaw)
      ? industryRaw
      : 'education') as Industry;

    const full_name = sanitizeText(formData.get('full_name'), 120);
    const email = sanitizeText(formData.get('email'), 254).toLowerCase();
    const phone = sanitizeText(formData.get('phone'), 40);
    const current_state = sanitizeText(formData.get('current_state'), 20);
    const preferred_work_location = sanitizeText(formData.get('preferred_work_location'), 160);
    const category = sanitizeText(formData.get('category'), 60) || 'special_education';
    const primary_role = sanitizeText(formData.get('primary_role'), 160) || job_title;
    const years_of_experience = sanitizeText(formData.get('years_of_experience'), 60);
    const highest_education = sanitizeText(formData.get('highest_education'), 100);
    const tax_preference = sanitizeText(formData.get('tax_preference'), 100) || 'W-2 Direct Payroll';
    const licenses_held = sanitizeText(formData.get('licenses_held'), 300);
    const certifications_held = sanitizeText(formData.get('certifications_held'), 300);
    const availability_date = sanitizeText(formData.get('availability_date'), 30);
    const linkedin_url = sanitizeText(formData.get('linkedin_url'), 250);
    const cover_letter = sanitizeText(formData.get('cover_letter'), 2500);
    const privacyConsent =
      formData.get('privacy_consent') === 'on' || formData.get('privacy_consent') === 'true';
    const marketingConsent =
      formData.get('marketing_consent') === 'on' || formData.get('marketing_consent') === 'true';
    const resumeFile = formData.get('resume') as File | null;

    if (!full_name || !isValidEmail(email) || !phone || !current_state) {
      return jsonResponse(
        { success: false, error: 'Please complete all required candidate contact and state fields.', message: 'Validation error' },
        400
      );
    }

    if (!privacyConsent) {
      return jsonResponse(
        { success: false, error: 'You must accept the Privacy Policy and Terms & Conditions.', message: 'Consent required' },
        400
      );
    }

    if (isDuplicateSubmission(`apply:${email}:${job_title}`, 15000)) {
      return jsonResponse(
        { success: false, error: 'Your application was just submitted. Please wait a moment before resubmitting.', message: 'Duplicate' },
        429
      );
    }

    let resume_file_name = '';
    let resume_file_path = '';
    let resume_signed_url: string | null = null;

    if (resumeFile && typeof resumeFile.name === 'string' && resumeFile.size > 0) {
      const allowedExts = ['pdf', 'doc', 'docx'];
      const ext = resumeFile.name.split('.').pop()?.toLowerCase() || '';
      if (!allowedExts.includes(ext)) {
        return jsonResponse(
          { success: false, error: 'Invalid resume file type. Allowed formats: PDF, DOC, DOCX.', message: 'Validation error' },
          400
        );
      }

      if (resumeFile.size > 5 * 1024 * 1024) {
        return jsonResponse(
          { success: false, error: 'Resume file size exceeds the 5MB limit.', message: 'Validation error' },
          400
        );
      }

      resume_file_name = sanitizeText(resumeFile.name, 160);
      const cleanFileName = `${Date.now()}-${resume_file_name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      resume_file_path = `resumes/${cleanFileName}`;

      if (isLiveSupabaseConfigured && supabaseAdmin) {
        try {
          const bucket =
            import.meta.env.SUPABASE_STORAGE_BUCKET_RESUMES ||
            (typeof process !== 'undefined' ? process.env?.SUPABASE_STORAGE_BUCKET_RESUMES : '') ||
            'candidate-resumes';
          const fileBytes = new Uint8Array(await resumeFile.arrayBuffer());
          const contentType = resumeFile.type || 'application/pdf';

          let { error: uploadErr } = await supabaseAdmin.storage
            .from(bucket)
            .upload(cleanFileName, fileBytes, { contentType, upsert: false });

          // Auto-create private bucket if it does not exist yet and retry once
          if (uploadErr && /not found/i.test(uploadErr.message || '')) {
            await supabaseAdmin.storage.createBucket(bucket, { public: false }).catch(() => null);
            const retry = await supabaseAdmin.storage
              .from(bucket)
              .upload(cleanFileName, fileBytes, { contentType, upsert: false });
            uploadErr = retry.error;
          }

          if (!uploadErr) {
            resume_signed_url = await createSignedResumeUrl(resume_file_path, 3600);
          } else {
            console.warn('[Storage Upload Error]', uploadErr.message);
            resume_file_path = '';
          }
        } catch (storageErr) {
          console.warn('[Storage Upload Warning]', storageErr);
          resume_file_path = '';
        }
      }
    }

    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const userAgent = sanitizeText(request.headers.get('user-agent'), 300);

    let reference_code = `USAM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    let candidate_id = '';
    let application_id = '';
    let savedToLiveDb = false;

    const candidateNotes = [cover_letter, `[Payroll Preference]: ${tax_preference}`].filter(Boolean).join('\n');

    if (isLiveSupabaseConfigured && supabaseAdmin) {
      try {
        const { data: existingCand } = await supabaseAdmin
          .from('candidates')
          .select('id')
          .eq('email', email)
          .maybeSingle();

        if (existingCand) {
          candidate_id = existingCand.id;
          await supabaseAdmin
            .from('candidates')
            .update({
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
              notes: candidateNotes
            })
            .eq('id', candidate_id);
        } else {
          const { data: newCand } = await supabaseAdmin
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
              notes: candidateNotes,
              status: 'new_application'
            })
            .select()
            .single();

          if (newCand?.id) {
            candidate_id = newCand.id;
          }
        }

        if (candidate_id) {
          if (resume_file_name && resume_file_path) {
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

          const { data: appData } = await supabaseAdmin
            .from('applications')
            .insert({
              job_id: job_id || null,
              candidate_id,
              reference_code,
              status: 'submitted',
              cover_letter: candidateNotes,
              source: 'website_application'
            })
            .select()
            .single();

          if (appData?.id) {
            application_id = appData.id;
            savedToLiveDb = true;
          }

          await Promise.resolve(
            supabaseAdmin
              .from('consent_records')
              .insert([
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
                ...(marketingConsent
                  ? [
                      {
                        email,
                        phone,
                        form_type: 'job_application',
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
              entity_type: 'candidate',
              entity_id: candidate_id,
              activity_type: 'status_change',
              title: `New Candidate Application (${industry})`,
              description: `Applied for ${job_title} (Ref: ${reference_code})`
            })
          ).catch(console.warn);
        }
      } catch (dbErr) {
        console.warn('[Supabase Apply Warning - Using resilient store]', dbErr);
      }
    }

    const storeResult = mockDataStore.createCandidateAndApplication({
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
      cover_letter: candidateNotes,
      resume_file_name,
      resume_file_path
    });

    if (!savedToLiveDb) {
      reference_code = storeResult.application.reference_code;
      candidate_id = storeResult.candidate.id;
      application_id = storeResult.application.id;
    }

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

    const notifSummary = await sendApplicationNotifications({
      candidate_name: full_name,
      email,
      phone,
      job_title,
      reference_code,
      industry,
      current_state,
      tax_preference,
      licenses_held,
      certifications_held,
      years_of_experience,
      resume_file_name,
      resume_signed_url
    });

    return jsonResponse({
      success: true,
      message: 'Application submitted successfully.',
      referenceCode: reference_code,
      reference_code,
      candidate_id,
      application_id,
      emailDelivered: notifSummary.delivered,
      emailProviderStatus: notifSummary.message
    });
  } catch (err: any) {
    console.error('[API apply error]', err);
    return jsonResponse(
      { success: false, error: 'Unable to process application right now. Please try again.', message: 'Server error' },
      500
    );
  }
};
