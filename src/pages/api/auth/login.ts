import type { APIRoute } from 'astro';
import {
  supabase,
  supabaseAdmin,
  mockDataStore,
  isLiveSupabaseConfigured
} from '@/lib/supabase';
import {
  setSessionCookie,
  getPortalRedirectForRole,
  logSecurityAudit
} from '@/lib/auth';
import {
  sanitizeText,
  isValidEmail,
  jsonResponse,
  isLoginRateLimited,
  recordFailedLoginAttempt,
  clearFailedLoginAttempts
} from '@/lib/validation';
import type { UserRole } from '@/types';

export const POST: APIRoute = async ({ request, cookies }) => {
  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const userAgent = request.headers.get('user-agent') || '';
  const requestUrl = new URL(request.url);

  try {
    const body = await request.json();
    const email = sanitizeText(body.email, 254).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const portal = body.portal === 'job_poster' ? 'job_poster' : 'admin';

    if (!isValidEmail(email) || !password || password.length < 6) {
      return jsonResponse({ success: false, error: 'Valid email and password are required.', message: 'Invalid input' }, 400);
    }

    const rateLimitKey = `${clientIp}:${email}`;
    const rateStatus = isLoginRateLimited(rateLimitKey);
    if (rateStatus.limited) {
      await logSecurityAudit({
        event_type: 'login_rate_limited',
        actor_email: email,
        ip_address: clientIp,
        user_agent: userAgent,
        metadata: { portal, retryAfterSeconds: rateStatus.retryAfterSeconds }
      });
      return jsonResponse(
        {
          success: false,
          error: `Too many failed sign-in attempts. Please try again in ${Math.ceil(rateStatus.retryAfterSeconds / 60)} minute(s).`,
          message: 'Rate limit exceeded'
        },
        429
      );
    }

    let resolvedUser: {
      userId: string;
      profileId: string;
      email: string;
      fullName: string;
      role: UserRole;
      isActive: boolean;
      supabaseAccessToken?: string;
    } | null = null;

    // 1. Live Supabase Auth Path
    if (isLiveSupabaseConfigured && supabase) {
      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (authErr || !authData?.user) {
        recordFailedLoginAttempt(rateLimitKey);
        await logSecurityAudit({
          event_type: 'admin_login_failed',
          actor_email: email,
          ip_address: clientIp,
          user_agent: userAgent,
          metadata: { portal, reason: authErr?.message || 'Invalid credentials' }
        });
        return jsonResponse(
          { success: false, error: 'Invalid email or password.', message: 'Authentication failed' },
          401
        );
      }

      const authUser = authData.user;
      const accessToken = authData.session?.access_token;

      // Look up profile role & active status
      let profileRow: any = null;
      if (supabaseAdmin) {
        const { data } = await supabaseAdmin
          .from('profiles')
          .select('id, user_id, full_name, email, role, is_active')
          .or(`user_id.eq.${authUser.id},email.eq.${email}`)
          .maybeSingle();
        profileRow = data;
      } else {
        const { data } = await supabase
          .from('profiles')
          .select('id, user_id, full_name, email, role, is_active')
          .or(`user_id.eq.${authUser.id},email.eq.${email}`)
          .maybeSingle();
        profileRow = data;
      }

      if (!profileRow) {
        await logSecurityAudit({
          event_type: 'admin_login_failed',
          actor_id: authUser.id,
          actor_email: email,
          ip_address: clientIp,
          user_agent: userAgent,
          metadata: { portal, reason: 'No authorized profile row found' }
        });
        return jsonResponse(
          { success: false, error: 'Account is not provisioned with an active USAMont portal role.', message: 'Access denied' },
          403
        );
      }

      if (!profileRow.is_active) {
        await logSecurityAudit({
          event_type: 'admin_login_failed',
          actor_id: authUser.id,
          actor_email: email,
          actor_role: profileRow.role,
          ip_address: clientIp,
          user_agent: userAgent,
          metadata: { portal, reason: 'Account deactivated' }
        });
        return jsonResponse(
          { success: false, error: 'Your account has been deactivated by an administrator.', message: 'Account inactive' },
          403
        );
      }

      resolvedUser = {
        userId: authUser.id,
        profileId: profileRow.id,
        email: profileRow.email,
        fullName: profileRow.full_name,
        role: profileRow.role as UserRole,
        isActive: Boolean(profileRow.is_active),
        supabaseAccessToken: accessToken
      };
    } else {
      // 2. Non-Supabase Offline / Standalone Store Mode (only when Supabase is not configured)
      const profile = mockDataStore.profiles.find((p) => p.email.toLowerCase() === email);
      const envDevPassword = import.meta.env.DEV_PORTAL_PASSWORD || process.env.DEV_PORTAL_PASSWORD || '';
      const storedHash = mockDataStore.localCredentialHashes[email];
      const crypto = await import('node:crypto');
      const providedHash = crypto.createHash('sha256').update(password).digest('hex');

      const isPasswordMatch = storedHash
        ? storedHash === providedHash
        : Boolean(envDevPassword && password === envDevPassword);

      if (!profile || !profile.is_active || !isPasswordMatch) {
        recordFailedLoginAttempt(rateLimitKey);
        await logSecurityAudit({
          event_type: 'admin_login_failed',
          actor_email: email,
          ip_address: clientIp,
          user_agent: userAgent,
          metadata: { portal, mode: 'standalone' }
        });
        return jsonResponse(
          { success: false, error: 'Invalid credentials or inactive account.', message: 'Authentication failed' },
          401
        );
      }

      resolvedUser = {
        userId: profile.user_id || profile.id,
        profileId: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        role: profile.role,
        isActive: profile.is_active
      };
    }

    // Strict RBAC portal boundary: if non-job-portal role logs into job_poster login or job_poster logs into admin login
    const redirectTo = getPortalRedirectForRole(resolvedUser.role);

    if (portal === 'admin' && resolvedUser.role === 'job_poster') {
      // Still set their job-portal session or refuse CRM entry and route cleanly to /job-portal/
      clearFailedLoginAttempts(rateLimitKey);
    setSessionCookie(cookies, resolvedUser, requestUrl, request.headers.get('x-forwarded-proto'));
      await logSecurityAudit({
        event_type: 'job_poster_redirected_from_admin_login',
        actor_id: resolvedUser.profileId,
        actor_email: resolvedUser.email,
        actor_role: resolvedUser.role,
        ip_address: clientIp,
        user_agent: userAgent
      });
      return jsonResponse({
        success: true,
        message: 'Job Poster role authenticated. Redirecting to isolated Job Publishing Portal.',
        redirectTo: '/job-portal/',
        user: {
          email: resolvedUser.email,
          fullName: resolvedUser.fullName,
          role: resolvedUser.role
        }
      });
    }

    if (portal === 'job_poster' && resolvedUser.role !== 'job_poster' && resolvedUser.role !== 'super_admin') {
      return jsonResponse(
        {
          success: false,
          error: 'This portal is restricted to Job Poster or Super Admin accounts. Please sign in through /admin/login/.',
          message: 'Portal mismatch'
        },
        403
      );
    }

    clearFailedLoginAttempts(rateLimitKey);
    setSessionCookie(cookies, resolvedUser, requestUrl, request.headers.get('x-forwarded-proto'));

    await logSecurityAudit({
      event_type: 'admin_login_success',
      actor_id: resolvedUser.profileId,
      actor_email: resolvedUser.email,
      actor_role: resolvedUser.role,
      ip_address: clientIp,
      user_agent: userAgent,
      metadata: { portal }
    });

    return jsonResponse({
      success: true,
      message: 'Authentication verified.',
      redirectTo: portal === 'job_poster' ? '/job-portal/' : redirectTo,
      user: {
        email: resolvedUser.email,
        fullName: resolvedUser.fullName,
        role: resolvedUser.role
      }
    });
  } catch (err: any) {
    console.error('[Auth Login Error]', err);
    return jsonResponse(
      { success: false, error: 'Unable to complete sign in. Please try again.', message: 'Server error' },
      500
    );
  }
};
