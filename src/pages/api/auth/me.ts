import type { APIRoute } from 'astro';
import { getSessionFromCookies } from '@/lib/auth';
import { jsonResponse } from '@/lib/validation';

export const GET: APIRoute = async ({ cookies }) => {
  const session = getSessionFromCookies(cookies);
  if (!session) {
    return jsonResponse({ success: false, error: 'Not authenticated', message: 'Unauthorized' }, 401);
  }
  return jsonResponse({
    success: true,
    message: 'Session active',
    data: {
      profileId: session.profileId,
      email: session.email,
      fullName: session.fullName,
      role: session.role
    }
  });
};
