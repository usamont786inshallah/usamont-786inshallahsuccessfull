import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';
import { createClient } from '@supabase/supabase-js';
import type { UserRole } from '@/types';
import { supabaseAdmin, mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';

export const SESSION_COOKIE_NAME = 'usamont_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export const CRM_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'sales',
  'recruiter',
  'recruitment_manager'
];

export const JOB_PORTAL_ROLES: UserRole[] = ['job_poster', 'super_admin'];

export interface SessionUser {
  userId: string;
  profileId: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  exp: number;
  supabaseAccessToken?: string;
}

function getSessionSecret(): string {
  return (
    import.meta.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    'usamont-internal-session-signing-key-change-in-prod'
  );
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createSessionCookieValue(session: Omit<SessionUser, 'exp'>): string {
  const fullSession: SessionUser = {
    ...session,
    exp: Date.now() + SESSION_TTL_MS
  };
  const encodedPayload = Buffer.from(JSON.stringify(fullSession), 'utf8').toString('base64url');
  const signature = signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifySessionCookieValue(rawCookie?: string): SessionUser | null {
  if (!rawCookie || !rawCookie.includes('.')) return null;
  const [encodedPayload, signature] = rawCookie.split('.');
  if (!encodedPayload || !signature) return null;

  const expectedSig = signPayload(encodedPayload);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as SessionUser;
    if (!parsed || !parsed.email || !parsed.role || !parsed.exp || parsed.exp < Date.now() || !parsed.isActive) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getSessionFromCookies(cookies: AstroCookies): SessionUser | null {
  const raw = cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionCookieValue(raw);
}

export function setSessionCookie(
  cookies: AstroCookies,
  session: Omit<SessionUser, 'exp'>,
  requestUrl?: URL,
  forwardedProto?: string | null
): void {
  const token = createSessionCookieValue(session);
  const isSecure =
    forwardedProto === 'https' ||
    (requestUrl ? requestUrl.protocol === 'https:' : import.meta.env.PROD);
  cookies.set(SESSION_COOKIE_NAME, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure,
    maxAge: Math.floor(SESSION_TTL_MS / 1000)
  });
}

export function clearSessionCookie(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}

export function getPortalRedirectForRole(role: UserRole): string {
  return role === 'job_poster' ? '/job-portal/' : '/admin/';
}

export function getDbClientForSession(session: SessionUser | null) {
  if (supabaseAdmin) return supabaseAdmin;
  const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL || '';
  const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || '';
  if (isLiveSupabaseConfigured && supabaseUrl && supabaseAnonKey) {
    return createClient(supabaseUrl, supabaseAnonKey, {
      global: session?.supabaseAccessToken
        ? { headers: { Authorization: `Bearer ${session.supabaseAccessToken}` } }
        : undefined,
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  }
  return null;
}

export async function createSignedResumeUrlDetailed(
  filePath: string,
  expiresInSeconds = 300
): Promise<{ signedUrl: string | null; reason?: string }> {
  if (!filePath) return { signedUrl: null, reason: 'Empty file path.' };
  if (!isLiveSupabaseConfigured) return { signedUrl: null, reason: 'Live Supabase is not configured.' };
  if (!supabaseAdmin) return { signedUrl: null, reason: 'SUPABASE_SERVICE_ROLE_KEY is missing on the server.' };

  const bucket =
    import.meta.env.SUPABASE_STORAGE_BUCKET_RESUMES ||
    (typeof process !== 'undefined' ? process.env?.SUPABASE_STORAGE_BUCKET_RESUMES : '') ||
    'candidate-resumes';
  const normalizedPath = filePath.replace(/^resumes\//, '');
  const candidatesToTry = normalizedPath !== filePath ? [normalizedPath, filePath] : [normalizedPath];

  let lastReason = 'Storage object not found.';
  try {
    for (const candidatePath of candidatesToTry) {
      const { data, error } = await supabaseAdmin.storage
        .from(bucket)
        .createSignedUrl(candidatePath, expiresInSeconds);
      if (!error && data?.signedUrl) {
        return { signedUrl: data.signedUrl };
      }
      if (error?.message) {
        lastReason = error.message;
      }
    }
    return { signedUrl: null, reason: lastReason };
  } catch (err: any) {
    return { signedUrl: null, reason: err?.message || 'Storage error creating signed URL.' };
  }
}

export async function createSignedResumeUrl(filePath: string, expiresInSeconds = 300): Promise<string | null> {
  const { signedUrl } = await createSignedResumeUrlDetailed(filePath, expiresInSeconds);
  return signedUrl;
}

export async function logSecurityAudit(params: {
  event_type: string;
  actor_id?: string;
  actor_email?: string;
  actor_role?: string;
  target_id?: string;
  ip_address?: string;
  user_agent?: string;
  metadata?: Record<string, any>;
}): Promise<void> {
  mockDataStore.saveAuditLog({
    event_type: params.event_type,
    actor_id: params.actor_id,
    actor_email: params.actor_email,
    actor_role: params.actor_role,
    target_id: params.target_id,
    ip_address: params.ip_address || '',
    user_agent: params.user_agent || '',
    metadata: params.metadata || {},
    created_at: new Date().toISOString()
  });

  if (isLiveSupabaseConfigured && supabaseAdmin) {
    try {
      await supabaseAdmin.from('security_audit_logs').insert({
        event_type: params.event_type,
        actor_id: params.actor_id || null,
        actor_email: params.actor_email || null,
        actor_role: params.actor_role || null,
        target_id: params.target_id || null,
        ip_address: params.ip_address || null,
        user_agent: params.user_agent || null,
        metadata: params.metadata || {}
      });
    } catch (e) {
      console.warn('[Security Audit Warning]', e);
    }
  }
}
