import type { APIRoute } from 'astro';
import { supabaseAdmin, mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';

export const GET: APIRoute = async ({ url }) => {
  try {
    let leads: any[] = [];
    let staffingRequests: any[] = [];
    let jobs: any[] = [];
    let candidates: any[] = [];
    let applications: any[] = [];
    let profiles: any[] = [];

    if (isLiveSupabaseConfigured && supabaseAdmin) {
      const [leadsRes, reqsRes, jobsRes, candRes, appsRes, profRes] = await Promise.all([
        supabaseAdmin.from('client_leads').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('staffing_requests').select('*, positions:staffing_request_positions(*)').order('created_at', { ascending: false }),
        supabaseAdmin.from('jobs').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('candidates').select('*, documents:candidate_documents(*), credentials:candidate_credentials(*)').order('created_at', { ascending: false }),
        supabaseAdmin.from('applications').select('*, job:jobs(*), candidate:candidates(*)').order('created_at', { ascending: false }),
        supabaseAdmin.from('profiles').select('*').order('created_at', { ascending: true })
      ]);

      leads = leadsRes.data || [];
      staffingRequests = reqsRes.data || [];
      jobs = jobsRes.data || [];
      candidates = candRes.data || [];
      applications = appsRes.data || [];
      profiles = profRes.data || [];
    } else {
      leads = mockDataStore.leads;
      staffingRequests = mockDataStore.staffingRequests;
      jobs = mockDataStore.jobs;
      candidates = mockDataStore.candidates;
      applications = mockDataStore.applications;
      profiles = mockDataStore.profiles;
    }

    return new Response(JSON.stringify({
      success: true,
      data: {
        leads,
        staffingRequests,
        jobs,
        candidates,
        applications,
        profiles
      }
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    console.error('[Admin Operations GET Error]', err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { action, payload } = body;

    if (!action) {
      return new Response(JSON.stringify({ error: 'Action is required' }), { status: 400 });
    }

    // 1. UPDATE LEAD STATUS
    if (action === 'update_lead_status') {
      const { lead_id, status, notes } = payload;
      if (isLiveSupabaseConfigured && supabaseAdmin) {
        await supabaseAdmin.from('client_leads').update({ status, updated_at: new Date().toISOString() }).eq('id', lead_id);
        await supabaseAdmin.from('activities').insert({
          entity_type: 'lead',
          entity_id: lead_id,
          activity_type: 'status_change',
          title: 'Lead Pipeline Stage Changed',
          description: `Updated status to ${status}. ${notes || ''}`
        });
      } else {
        mockDataStore.updateLeadStatus(lead_id, status);
      }
      return new Response(JSON.stringify({ success: true, message: 'Lead status updated' }));
    }

    // 2. UPDATE APPLICATION STATUS
    if (action === 'update_application_status') {
      const { application_id, status } = payload;
      if (isLiveSupabaseConfigured && supabaseAdmin) {
        await supabaseAdmin.from('applications').update({ status, updated_at: new Date().toISOString() }).eq('id', application_id);
        await supabaseAdmin.from('activities').insert({
          entity_type: 'application',
          entity_id: application_id,
          activity_type: 'status_change',
          title: 'Application Stage Changed',
          description: `Updated recruitment stage to ${status}`
        });
      } else {
        mockDataStore.updateApplicationStatus(application_id, status);
      }
      return new Response(JSON.stringify({ success: true, message: 'Application stage updated' }));
    }

    // 3. SAVE / EDIT JOB
    if (action === 'save_job') {
      const { job } = payload;
      let saved: any;
      if (isLiveSupabaseConfigured && supabaseAdmin) {
        if (job.id && !job.id.startsWith('job-')) {
          const { data, error } = await supabaseAdmin.from('jobs').update({
            ...job,
            updated_at: new Date().toISOString()
          }).eq('id', job.id).select().single();
          if (error) throw error;
          saved = data;
        } else {
          delete job.id;
          const { data, error } = await supabaseAdmin.from('jobs').insert({
            ...job,
            created_at: new Date().toISOString()
          }).select().single();
          if (error) throw error;
          saved = data;
        }
      } else {
        saved = mockDataStore.saveJob(job);
      }
      return new Response(JSON.stringify({ success: true, job: saved }));
    }

    // 4. DELETE / ARCHIVE JOB
    if (action === 'delete_job') {
      const { job_id } = payload;
      if (isLiveSupabaseConfigured && supabaseAdmin) {
        await supabaseAdmin.from('jobs').delete().eq('id', job_id);
      } else {
        mockDataStore.deleteJob(job_id);
      }
      return new Response(JSON.stringify({ success: true, message: 'Job removed' }));
    }

    // 5. VERIFY CREDENTIAL
    if (action === 'verify_credential') {
      const { candidate_id, credential_id, verification_status } = payload;
      if (isLiveSupabaseConfigured && supabaseAdmin) {
        await supabaseAdmin.from('candidate_credentials').update({
          verification_status,
          verified_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }).eq('id', credential_id);
      } else {
        const cand = mockDataStore.candidates.find(c => c.id === candidate_id);
        if (cand && cand.credentials) {
          const cred = cand.credentials.find(cr => cr.id === credential_id);
          if (cred) {
            cred.verification_status = verification_status;
            cred.verified_at = new Date().toISOString();
          }
        }
      }
      return new Response(JSON.stringify({ success: true, message: 'Credential updated' }));
    }

    return new Response(JSON.stringify({ error: `Unknown action: ${action}` }), { status: 400 });

  } catch (err: any) {
    console.error('[Admin Operations POST Error]', err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
