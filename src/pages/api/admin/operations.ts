import type { APIRoute } from 'astro';
import { mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';
import {
  getSessionFromCookies,
  CRM_ROLES,
  getDbClientForSession,
  createSignedResumeUrlDetailed,
  logSecurityAudit
} from '@/lib/auth';
import { sanitizeText, sanitizeStringArray, generateJobSlug, jsonResponse } from '@/lib/validation';

const RESUME_AUTHORIZED_ROLES = ['super_admin', 'admin', 'recruiter', 'recruitment_manager'];

export const GET: APIRoute = async ({ cookies }) => {
  const session = getSessionFromCookies(cookies);
  if (!session) {
    return jsonResponse({ success: false, error: 'Authentication required.', message: 'Unauthorized' }, 401);
  }
  if (!CRM_ROLES.includes(session.role)) {
    return jsonResponse(
      { success: false, error: 'Job Poster accounts cannot access Operations CRM data.', message: 'Forbidden' },
      403
    );
  }

  try {
    let leads: any[] = [];
    let staffingRequests: any[] = [];
    let jobs: any[] = [];
    let candidates: any[] = [];
    let applications: any[] = [];
    let profiles: any[] = [];
    let auditLogs: any[] = [];

    const db = getDbClientForSession(session);

    if (isLiveSupabaseConfigured && db) {
      const [leadsRes, reqsRes, jobsRes, candRes, appsRes, profRes] = await Promise.all([
        db.from('client_leads').select('*').order('created_at', { ascending: false }),
        db.from('staffing_requests').select('*, positions:staffing_request_positions(*)').order('created_at', { ascending: false }),
        db.from('jobs').select('*').order('created_at', { ascending: false }),
        db.from('candidates').select('*, documents:candidate_documents(*), credentials:candidate_credentials(*)').order('created_at', { ascending: false }),
        db.from('applications').select('*, job:jobs(*), candidate:candidates(*)').order('created_at', { ascending: false }),
        db.from('profiles').select('id, user_id, full_name, email, role, phone, is_active, created_at').order('created_at', { ascending: true })
      ]);

      leads = leadsRes.data || [];
      staffingRequests = reqsRes.data || [];
      jobs = jobsRes.data || [];
      candidates = candRes.data || [];
      applications = appsRes.data || [];
      profiles = profRes.data || [];

      if (session.role === 'super_admin') {
        const auditRes = await db
          .from('security_audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);
        auditLogs = auditRes.data || [];
      }
    } else {
      leads = mockDataStore.leads;
      staffingRequests = mockDataStore.staffingRequests;
      jobs = mockDataStore.jobs;
      candidates = mockDataStore.candidates;
      applications = mockDataStore.applications;
      profiles = mockDataStore.profiles;
      auditLogs = session.role === 'super_admin' ? mockDataStore.securityAuditLogs.slice(0, 50) : [];
    }

    return jsonResponse({
      success: true,
      message: 'CRM operations dataset loaded.',
      data: {
        leads,
        staffingRequests,
        jobs,
        candidates,
        applications,
        profiles,
        auditLogs
      }
    });
  } catch (err: any) {
    console.error('[Admin Operations GET Error]', err);
    return jsonResponse({ success: false, error: 'Unable to load operations data.', message: 'Server error' }, 500);
  }
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = getSessionFromCookies(cookies);
  if (!session) {
    return jsonResponse({ success: false, error: 'Authentication required.', message: 'Unauthorized' }, 401);
  }
  if (!CRM_ROLES.includes(session.role)) {
    return jsonResponse(
      { success: false, error: 'Access denied for this role.', message: 'Forbidden' },
      403
    );
  }

  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const userAgent = request.headers.get('user-agent') || '';
  const db = getDbClientForSession(session);

  try {
    const body = await request.json();
    const action = sanitizeText(body.action, 60);
    const payload = body.payload || {};

    if (!action) {
      return jsonResponse({ success: false, error: 'Action is required.', message: 'Bad request' }, 400);
    }

    // 1. UPDATE LEAD STATUS
    if (action === 'update_lead_status') {
      const lead_id = sanitizeText(payload.lead_id, 80);
      const status = sanitizeText(payload.status, 40);
      const notes = sanitizeText(payload.notes, 400);
      if (!lead_id || !status) {
        return jsonResponse({ success: false, error: 'Lead ID and status are required.', message: 'Validation error' }, 400);
      }

      if (isLiveSupabaseConfigured && db) {
        const { error } = await db
          .from('client_leads')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', lead_id);
        if (error) {
          return jsonResponse({ success: false, error: 'Failed to update lead status.', message: 'Database error' }, 400);
        }
        await db.from('activities').insert({
          entity_type: 'lead',
          entity_id: lead_id,
          activity_type: 'status_change',
          title: 'Lead Pipeline Stage Changed',
          description: `Updated status to ${status}. ${notes}`,
          performed_by: session.profileId
        });
      } else {
        mockDataStore.updateLeadStatus(lead_id, status);
      }

      await logSecurityAudit({
        event_type: 'lead_status_updated',
        actor_id: session.profileId,
        actor_email: session.email,
        actor_role: session.role,
        target_id: lead_id,
        ip_address: clientIp,
        user_agent: userAgent,
        metadata: { status }
      });

      return jsonResponse({ success: true, message: 'Lead status updated.' });
    }

    // 2. UPDATE APPLICATION STATUS
    if (action === 'update_application_status') {
      const application_id = sanitizeText(payload.application_id, 80);
      const status = sanitizeText(payload.status, 40);
      if (!application_id || !status) {
        return jsonResponse({ success: false, error: 'Application ID and status are required.', message: 'Validation error' }, 400);
      }

      if (isLiveSupabaseConfigured && db) {
        const { error } = await db
          .from('applications')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', application_id);
        if (error) {
          return jsonResponse({ success: false, error: 'Failed to update application stage.', message: 'Database error' }, 400);
        }
        await db.from('activities').insert({
          entity_type: 'application',
          entity_id: application_id,
          activity_type: 'status_change',
          title: 'Application Stage Changed',
          description: `Updated recruitment stage to ${status}`,
          performed_by: session.profileId
        });
      } else {
        mockDataStore.updateApplicationStatus(application_id, status);
      }

      return jsonResponse({ success: true, message: 'Application stage updated.' });
    }

    // 3. SAVE / EDIT JOB
    if (action === 'save_job') {
      const rawJob = payload.job || {};
      const title = sanitizeText(rawJob.title, 180);
      if (!title) {
        return jsonResponse({ success: false, error: 'Job title is required.', message: 'Validation error' }, 400);
      }

      const city = sanitizeText(rawJob.city, 100);
      const state = sanitizeText(rawJob.state, 10).toUpperCase() || 'NC';
      const is_active = rawJob.is_active !== undefined ? Boolean(rawJob.is_active) : true;
      const status = is_active ? 'published' : 'closed';

      const jobPayload: Record<string, any> = {
        title,
        slug: sanitizeText(rawJob.slug, 120) || generateJobSlug(title, city, state),
        industry: ['education', 'healthcare', 'light_industrial'].includes(rawJob.industry)
          ? rawJob.industry
          : 'education',
        category: sanitizeText(rawJob.category, 60) || 'special_education',
        employment_type: sanitizeText(rawJob.employment_type, 60) || 'W-2 / 1099 Contract',
        state,
        city,
        zip_code: sanitizeText(rawJob.zip_code, 16),
        location_display: sanitizeText(rawJob.location_display, 140) || `${city ? `${city}, ` : ''}${state}`,
        contract_duration: sanitizeText(rawJob.contract_duration, 100) || 'Contract Assignment',
        schedule: sanitizeText(rawJob.schedule, 120) || 'Monday – Friday',
        salary_range_display: sanitizeText(rawJob.salary_range_display, 120),
        description: sanitizeText(rawJob.description, 4000),
        responsibilities: sanitizeStringArray(rawJob.responsibilities),
        requirements: sanitizeStringArray(rawJob.requirements),
        certifications_required: sanitizeStringArray(rawJob.certifications_required),
        benefits: sanitizeStringArray(rawJob.benefits),
        status,
        is_active,
        is_featured: Boolean(rawJob.is_featured),
        updated_by: session.profileId,
        updated_at: new Date().toISOString()
      };

      let saved: any;
      if (isLiveSupabaseConfigured && db) {
        if (rawJob.id && !String(rawJob.id).startsWith('job-')) {
          const { data, error } = await db
            .from('jobs')
            .update(jobPayload)
            .eq('id', rawJob.id)
            .select()
            .single();
          if (error) {
            return jsonResponse({ success: false, error: 'Failed to update job.', message: 'Database error' }, 400);
          }
          saved = data;
        } else {
          jobPayload.created_by = session.profileId;
          const { data, error } = await db.from('jobs').insert(jobPayload).select().single();
          if (error) {
            return jsonResponse({ success: false, error: 'Failed to create job.', message: 'Database error' }, 400);
          }
          saved = data;
        }
      } else {
        saved = mockDataStore.saveJob({ ...(rawJob.id ? { id: rawJob.id } : {}), ...jobPayload });
      }

      return jsonResponse({ success: true, message: 'Job posting saved.', data: { job: saved }, job: saved });
    }

    // 4. DELETE JOB (Admin / Super Admin only)
    if (action === 'delete_job') {
      if (!['super_admin', 'admin'].includes(session.role)) {
        return jsonResponse({ success: false, error: 'Only admins can permanently remove job listings.', message: 'Forbidden' }, 403);
      }
      const job_id = sanitizeText(payload.job_id, 80);
      if (!job_id) {
        return jsonResponse({ success: false, error: 'Job ID is required.', message: 'Validation error' }, 400);
      }

      if (isLiveSupabaseConfigured && db && !job_id.startsWith('job-')) {
        const { error } = await db.from('jobs').delete().eq('id', job_id);
        if (error) {
          return jsonResponse({ success: false, error: 'Failed to delete job.', message: 'Database error' }, 400);
        }
      } else {
        mockDataStore.deleteJob(job_id);
      }

      await logSecurityAudit({
        event_type: 'job_deleted',
        actor_id: session.profileId,
        actor_email: session.email,
        actor_role: session.role,
        target_id: job_id,
        ip_address: clientIp,
        user_agent: userAgent
      });

      return jsonResponse({ success: true, message: 'Job posting removed.' });
    }

    // 5. VERIFY CREDENTIAL
    if (action === 'verify_credential') {
      const candidate_id = sanitizeText(payload.candidate_id, 80);
      const credential_id = sanitizeText(payload.credential_id, 80);
      const verification_status = sanitizeText(payload.verification_status, 30);

      if (isLiveSupabaseConfigured && db) {
        const { error } = await db
          .from('candidate_credentials')
          .update({
            verification_status,
            verified_by: session.profileId,
            verified_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('id', credential_id);
        if (error) {
          return jsonResponse({ success: false, error: 'Failed to update credential.', message: 'Database error' }, 400);
        }
      } else {
        const cand = mockDataStore.candidates.find((c) => c.id === candidate_id);
        if (cand && cand.credentials) {
          const cred = cand.credentials.find((cr) => cr.id === credential_id);
          if (cred) {
            cred.verification_status = verification_status as any;
            cred.verified_at = new Date().toISOString();
          }
        }
      }
      return jsonResponse({ success: true, message: 'Credential verification updated.' });
    }

    // 6. GENERATE SHORT-LIVED SIGNED RESUME URL (Authorized CRM recruitment roles only)
    if (action === 'get_signed_resume_url') {
      if (!RESUME_AUTHORIZED_ROLES.includes(session.role)) {
        return jsonResponse({ success: false, error: 'Role not authorized to view candidate resumes.', message: 'Forbidden' }, 403);
      }
      const file_path = sanitizeText(payload.file_path, 250);
      if (!file_path) {
        return jsonResponse({ success: false, error: 'File path is required.', message: 'Validation error' }, 400);
      }

      const { signedUrl, reason } = await createSignedResumeUrlDetailed(file_path, 300);
      if (!signedUrl) {
        return jsonResponse(
          {
            success: false,
            error: `Signed URL unavailable (${reason || 'file not found in candidate-resumes storage'}).`,
            message: 'Unavailable'
          },
          404
        );
      }

      return jsonResponse({
        success: true,
        message: 'Short-lived signed URL generated.',
        data: { signedUrl }
      });
    }

    return jsonResponse({ success: false, error: `Unknown action: ${action}`, message: 'Bad request' }, 400);
  } catch (err: any) {
    console.error('[Admin Operations POST Error]', err);
    return jsonResponse({ success: false, error: 'Server error processing operation.', message: 'Server error' }, 500);
  }
};
