import type { APIRoute } from 'astro';
import { clearSessionCookie, getSessionFromCookies, logSecurityAudit } from '@/lib/auth';
import { jsonResponse } from '@/lib/validation';

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = getSessionFromCookies(cookies);
  if (session) {
    await logSecurityAudit({
      event_type: 'portal_logout',
      actor_id: session.profileId,
      actor_email: session.email,
      actor_role: session.role,
      ip_address: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1',
      user_agent: request.headers.get('user-agent') || ''
    });
  }
  clearSessionCookie(cookies);
  return jsonResponse({ success: true, message: 'Signed out cleanly.' });
};

export const GET: APIRoute = async ({ cookies, redirect, url }) => {
  clearSessionCookie(cookies);
  const target = url.searchParams.get('portal') === 'job_poster' ? '/job-portal/login/' : '/admin/login/';
  return redirect(target, 302);
};
