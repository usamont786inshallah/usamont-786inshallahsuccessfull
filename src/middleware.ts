import { defineMiddleware } from 'astro:middleware';
import {
  getSessionFromCookies,
  CRM_ROLES,
  JOB_PORTAL_ROLES,
  getPortalRedirectForRole
} from '@/lib/auth';

export const onRequest = defineMiddleware(async (context, next) => {
  const pathname = context.url.pathname;

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isAdminLogin = pathname === '/admin/login' || pathname === '/admin/login/';
  const isJobPortalRoute = pathname === '/job-portal' || pathname.startsWith('/job-portal/');
  const isJobPortalLogin = pathname === '/job-portal/login' || pathname === '/job-portal/login/';
  const isApiRoute = pathname === '/api' || pathname.startsWith('/api/');

  // Enforce server-side RBAC BEFORE rendering internal portal or admin routes
  if (isAdminRoute || isJobPortalRoute) {
    const session = getSessionFromCookies(context.cookies);

    if (isAdminLogin || isJobPortalLogin) {
      if (session) {
        return context.redirect(getPortalRedirectForRole(session.role), 302);
      }
    } else if (isAdminRoute) {
      if (!session) {
        return context.redirect('/admin/login/', 302);
      }
      if (session.role === 'job_poster' || !CRM_ROLES.includes(session.role)) {
        return context.redirect('/job-portal/', 302);
      }
    } else if (isJobPortalRoute) {
      if (!session) {
        return context.redirect('/job-portal/login/', 302);
      }
      if (!JOB_PORTAL_ROLES.includes(session.role)) {
        return context.redirect('/admin/', 302);
      }
    }
  }

  const response = await next();
  const headers = new Headers(response.headers);

  // Site-wide HTTP Security Headers
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  // Strict crawler blocking on all internal portals and API endpoints
  if (isAdminRoute || isJobPortalRoute || isApiRoute) {
    headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
    if (!headers.has('Cache-Control')) {
      headers.set('Cache-Control', 'no-store');
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
});
