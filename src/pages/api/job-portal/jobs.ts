import type { APIRoute } from 'astro';
import {
  getSessionFromCookies,
  JOB_PORTAL_ROLES,
  getDbClientForSession,
  logSecurityAudit
} from '@/lib/auth';
import { mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';
import {
  sanitizeText,
  sanitizeStringArray,
  generateJobSlug,
  jsonResponse
} from '@/lib/validation';
import type { Job, JobStatus } from '@/types';

export const GET: APIRoute = async ({ cookies }) => {
  const session = getSessionFromCookies(cookies);
  if (!session || !JOB_PORTAL_ROLES.includes(session.role)) {
    return jsonResponse(
      { success: false, error: 'Job Portal authentication required.', message: 'Unauthorized' },
      session ? 403 : 401
    );
  }

  try {
    let jobs: Job[] = [];
    const db = getDbClientForSession(session);

    if (isLiveSupabaseConfigured && db) {
      const { data, error } = await db
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        jobs = data as Job[];
      } else {
        jobs = mockDataStore.jobs;
      }
    } else {
      jobs = mockDataStore.jobs;
    }

    return jsonResponse({
      success: true,
      message: 'Jobs loaded',
      data: { jobs }
    });
  } catch (err: any) {
    console.error('[Job Portal GET Error]', err);
    return jsonResponse({ success: false, error: 'Unable to load job postings.', message: 'Server error' }, 500);
  }
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = getSessionFromCookies(cookies);
  if (!session || !JOB_PORTAL_ROLES.includes(session.role)) {
    return jsonResponse(
      { success: false, error: 'Unauthorized action.', message: 'Forbidden' },
      session ? 403 : 401
    );
  }

  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const userAgent = request.headers.get('user-agent') || '';

  try {
    const body = await request.json();
    const action = sanitizeText(body.action, 50);
    const payload = body.payload || {};
    const db = getDbClientForSession(session);

    if (action === 'save_job') {
      const rawJob = payload.job || {};
      const title = sanitizeText(rawJob.title, 180);
      if (!title) {
        return jsonResponse({ success: false, error: 'Job title is required.', message: 'Validation error' }, 400);
      }

      const city = sanitizeText(rawJob.city, 100);
      const state = sanitizeText(rawJob.state, 10).toUpperCase() || 'TX';
      const zip_code = sanitizeText(rawJob.zip_code, 16);
      const statusInput = sanitizeText(rawJob.status, 20) as JobStatus;
      const status: JobStatus = ['draft', 'published', 'closed'].includes(statusInput)
        ? statusInput
        : rawJob.is_active === false
          ? 'closed'
          : 'published';
      const is_active = status === 'published';

      const normalizedSlug =
        sanitizeText(rawJob.slug, 120)
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-+|-+$/g, '') || generateJobSlug(title, city, state);

      const jobData: Record<string, any> = {
        title,
        slug: normalizedSlug,
        industry: ['education', 'healthcare', 'light_industrial'].includes(rawJob.industry)
          ? rawJob.industry
          : 'education',
        category: sanitizeText(rawJob.category, 60) || 'special_education',
        employment_type: sanitizeText(rawJob.employment_type, 80) || 'W-2 / 1099 Contract',
        state,
        city,
        zip_code,
        location_display:
          sanitizeText(rawJob.location_display, 140) ||
          [city, state, zip_code ? zip_code : ''].filter(Boolean).join(', '),
        contract_duration: sanitizeText(rawJob.contract_duration, 100) || 'Contract Assignment',
        schedule: sanitizeText(rawJob.schedule || rawJob.shift_hours, 120) || 'Monday – Friday',
        shift_hours: sanitizeText(rawJob.shift_hours || rawJob.schedule, 120),
        salary_range_display: sanitizeText(rawJob.salary_range_display, 120),
        credentials_summary: sanitizeText(rawJob.credentials_summary, 300),
        description: sanitizeText(rawJob.description, 4000) || `${title} opening coordinated by USAMont.`,
        responsibilities: sanitizeStringArray(rawJob.responsibilities, 20, 300),
        requirements: sanitizeStringArray(rawJob.requirements, 20, 300),
        certifications_required: sanitizeStringArray(
          rawJob.certifications_required || rawJob.credentials_summary,
          15,
          200
        ),
        benefits: sanitizeStringArray(rawJob.benefits, 12, 200),
        status,
        is_active,
        is_featured: Boolean(rawJob.is_featured),
        application_deadline: sanitizeText(rawJob.application_deadline, 20) || null,
        updated_by: session.profileId,
        updated_at: new Date().toISOString()
      };

      const isUpdate = Boolean(rawJob.id && !String(rawJob.id).startsWith('job-'));
      let savedJob: Job | null = null;

      if (isLiveSupabaseConfigured && db) {
        if (isUpdate) {
          const { data, error } = await db
            .from('jobs')
            .update(jobData)
            .eq('id', rawJob.id)
            .select()
            .single();
          if (error) {
            console.warn('[Job Portal Update DB Error]', error.message);
            return jsonResponse({ success: false, error: 'Unable to update job posting.', message: 'Database error' }, 400);
          }
          savedJob = data as Job;
        } else {
          jobData.created_by = session.profileId;
          const { data, error } = await db
            .from('jobs')
            .insert(jobData)
            .select()
            .single();
          if (error) {
            console.warn('[Job Portal Insert DB Error]', error.message);
            return jsonResponse({ success: false, error: 'Unable to create job posting. Check slug uniqueness.', message: 'Database error' }, 400);
          }
          savedJob = data as Job;
        }
      } else {
        savedJob = mockDataStore.saveJob({
          ...(rawJob.id ? { id: rawJob.id } : {}),
          ...jobData,
          created_by: isUpdate ? rawJob.created_by : session.profileId
        });
      }

      await logSecurityAudit({
        event_type: isUpdate ? 'job_updated' : 'job_created',
        actor_id: session.profileId,
        actor_email: session.email,
        actor_role: session.role,
        target_id: savedJob?.id,
        ip_address: clientIp,
        user_agent: userAgent,
        metadata: { title, status, industry: jobData.industry }
      });

      return jsonResponse({
        success: true,
        message: isUpdate ? 'Job posting updated.' : 'Job posting created.',
        data: { job: savedJob }
      });
    }

    if (action === 'update_job_status') {
      const jobId = sanitizeText(payload.job_id, 80);
      const status = sanitizeText(payload.status, 20) as JobStatus;
      if (!jobId || !['draft', 'published', 'closed'].includes(status)) {
        return jsonResponse({ success: false, error: 'Valid job ID and status required.', message: 'Validation error' }, 400);
      }

      const is_active = status === 'published';
      if (isLiveSupabaseConfigured && db && !jobId.startsWith('job-')) {
        const { error } = await db
          .from('jobs')
          .update({ status, is_active, updated_by: session.profileId, updated_at: new Date().toISOString() })
          .eq('id', jobId);
        if (error) {
          return jsonResponse({ success: false, error: 'Failed to update job status.', message: 'Database error' }, 400);
        }
      } else {
        mockDataStore.saveJob({ id: jobId, status, is_active, updated_by: session.profileId });
      }

      await logSecurityAudit({
        event_type: 'job_status_changed',
        actor_id: session.profileId,
        actor_email: session.email,
        actor_role: session.role,
        target_id: jobId,
        ip_address: clientIp,
        user_agent: userAgent,
        metadata: { status }
      });

      return jsonResponse({ success: true, message: `Job status changed to ${status}.` });
    }

    if (action === 'duplicate_job') {
      const jobId = sanitizeText(payload.job_id, 80);
      let sourceJob: Job | undefined;

      if (isLiveSupabaseConfigured && db && !jobId.startsWith('job-')) {
        const { data } = await db.from('jobs').select('*').eq('id', jobId).single();
        sourceJob = data as Job | undefined;
      } else {
        sourceJob = mockDataStore.jobs.find((j) => j.id === jobId);
      }

      if (!sourceJob) {
        return jsonResponse({ success: false, error: 'Source job not found.', message: 'Not found' }, 404);
      }

      const copyPayload: Record<string, any> = {
        title: `${sourceJob.title} (Copy)`,
        slug: generateJobSlug(`${sourceJob.title} copy`, sourceJob.city, sourceJob.state),
        industry: sourceJob.industry || 'education',
        category: sourceJob.category,
        employment_type: sourceJob.employment_type,
        state: sourceJob.state,
        city: sourceJob.city,
        zip_code: sourceJob.zip_code || '',
        location_display: sourceJob.location_display,
        contract_duration: sourceJob.contract_duration,
        schedule: sourceJob.schedule,
        shift_hours: sourceJob.shift_hours || sourceJob.schedule,
        salary_range_display: sourceJob.salary_range_display || '',
        credentials_summary: sourceJob.credentials_summary || '',
        description: sourceJob.description,
        responsibilities: sourceJob.responsibilities || [],
        requirements: sourceJob.requirements || [],
        certifications_required: sourceJob.certifications_required || [],
        benefits: sourceJob.benefits || [],
        status: 'draft',
        is_active: false,
        is_featured: false,
        created_by: session.profileId,
        updated_by: session.profileId
      };

      let duplicated: Job | null = null;
      if (isLiveSupabaseConfigured && db) {
        const { data, error } = await db.from('jobs').insert(copyPayload).select().single();
        if (error) {
          return jsonResponse({ success: false, error: 'Could not duplicate job.', message: 'Database error' }, 400);
        }
        duplicated = data as Job;
      } else {
        duplicated = mockDataStore.saveJob(copyPayload as Partial<Job>);
      }

      await logSecurityAudit({
        event_type: 'job_duplicated',
        actor_id: session.profileId,
        actor_email: session.email,
        actor_role: session.role,
        target_id: duplicated?.id,
        ip_address: clientIp,
        user_agent: userAgent,
        metadata: { sourceJobId: jobId }
      });

      return jsonResponse({
        success: true,
        message: 'Job duplicated as draft.',
        data: { job: duplicated }
      });
    }

    return jsonResponse({ success: false, error: `Unsupported action: ${action}`, message: 'Bad request' }, 400);
  } catch (err: any) {
    console.error('[Job Portal POST Error]', err);
    return jsonResponse({ success: false, error: 'Failed to process job action.', message: 'Server error' }, 500);
  }
};
