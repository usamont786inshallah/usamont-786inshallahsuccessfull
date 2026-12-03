import type { APIRoute } from 'astro';
import { getSessionFromCookies, logSecurityAudit } from '@/lib/auth';
import { supabaseAdmin, mockDataStore, isLiveSupabaseConfigured } from '@/lib/supabase';
import { sanitizeText, isValidEmail, jsonResponse } from '@/lib/validation';
import type { Profile, UserRole } from '@/types';

const ALLOWED_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'sales',
  'recruiter',
  'recruitment_manager',
  'job_poster'
];

export const GET: APIRoute = async ({ cookies }) => {
  const session = getSessionFromCookies(cookies);
  if (!session || session.role !== 'super_admin') {
    return jsonResponse(
      { success: false, error: 'Super Admin authorization required.', message: 'Forbidden' },
      session ? 403 : 401
    );
  }

  let profiles: Profile[] = [];
  if (isLiveSupabaseConfigured && supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });
    profiles = !error && data ? (data as Profile[]) : mockDataStore.profiles;
  } else {
    profiles = mockDataStore.profiles;
  }

  return jsonResponse({
    success: true,
    message: 'User directory fetched.',
    data: { profiles }
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = getSessionFromCookies(cookies);
  if (!session || session.role !== 'super_admin') {
    return jsonResponse(
      { success: false, error: 'Only Super Admins can provision or modify user access.', message: 'Forbidden' },
      session ? 403 : 401
    );
  }

  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const userAgent = request.headers.get('user-agent') || '';

  try {
    const body = await request.json();
    const action = sanitizeText(body.action, 50);
    const payload = body.payload || {};

    if (action === 'create_user' || action === 'invite_user') {
      const email = sanitizeText(payload.email, 254).toLowerCase();
      const fullName = sanitizeText(payload.full_name, 120);
      const role = sanitizeText(payload.role, 40) as UserRole;
      const phone = sanitizeText(payload.phone, 40);
      const initialPassword = typeof payload.password === 'string' ? payload.password : '';
      const sendInviteEmail = Boolean(payload.send_invite);

      if (!isValidEmail(email) || !fullName || !ALLOWED_ROLES.includes(role)) {
        return jsonResponse(
          { success: false, error: 'Valid full name, email, and role are required.', message: 'Validation error' },
          400
        );
      }

      if (!sendInviteEmail && (!initialPassword || initialPassword.length < 8)) {
        return jsonResponse(
          {
            success: false,
            error: 'Provide an initial password (minimum 8 characters) or choose Email Invite.',
            message: 'Validation error'
          },
          400
        );
      }

      if (isLiveSupabaseConfigured) {
        if (!supabaseAdmin) {
          return jsonResponse(
            {
              success: false,
              error: 'SUPABASE_SERVICE_ROLE_KEY must be configured on the server to provision Supabase Auth accounts.',
              message: 'Server configuration missing'
            },
            503
          );
        }

        let authUserId = '';
        if (sendInviteEmail) {
          const { data: inviteData, error: inviteErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
            data: { full_name: fullName, role }
          });
          if (inviteErr || !inviteData?.user) {
            return jsonResponse(
              { success: false, error: inviteErr?.message || 'Failed to invite user.', message: 'Auth error' },
              400
            );
          }
          authUserId = inviteData.user.id;
        } else {
          const { data: createData, error: createErr } = await supabaseAdmin.auth.admin.createUser({
            email,
            password: initialPassword,
            email_confirm: true,
            user_metadata: { full_name: fullName, role }
          });
          if (createErr || !createData?.user) {
            return jsonResponse(
              { success: false, error: createErr?.message || 'Failed to create user account.', message: 'Auth error' },
              400
            );
          }
          authUserId = createData.user.id;
        }

        const { data: profileData, error: profErr } = await supabaseAdmin
          .from('profiles')
          .upsert(
            {
              user_id: authUserId,
              full_name: fullName,
              email,
              role,
              phone: phone || null,
              is_active: true,
              updated_at: new Date().toISOString()
            },
            { onConflict: 'email' }
          )
          .select()
          .single();

        if (profErr) {
          return jsonResponse(
            { success: false, error: 'Auth user created, but failed to assign role profile.', message: 'Database error' },
            400
          );
        }

        await logSecurityAudit({
          event_type: 'admin_user_provisioned',
          actor_id: session.profileId,
          actor_email: session.email,
          actor_role: session.role,
          target_id: profileData?.id,
          ip_address: clientIp,
          user_agent: userAgent,
          metadata: { createdEmail: email, assignedRole: role, invite: sendInviteEmail }
        });

        return jsonResponse({
          success: true,
          message: sendInviteEmail
            ? `Invitation dispatched to ${email} (${role.replace(/_/g, ' ')}).`
            : `User account created for ${email} (${role.replace(/_/g, ' ')}).`,
          data: { profile: profileData }
        });
      } else {
        // Standalone non-Supabase local dev store fallback
        if (mockDataStore.profiles.some((p) => p.email.toLowerCase() === email)) {
          return jsonResponse({ success: false, error: 'A user with this email already exists.', message: 'Duplicate' }, 409);
        }
        const crypto = await import('node:crypto');
        if (initialPassword) {
          mockDataStore.localCredentialHashes[email] = crypto.createHash('sha256').update(initialPassword).digest('hex');
        }
        const newProfile: Profile = {
          id: `prof-${Date.now()}`,
          full_name: fullName,
          email,
          role,
          phone,
          is_active: true,
          created_at: new Date().toISOString()
        };
        mockDataStore.profiles.push(newProfile);

        await logSecurityAudit({
          event_type: 'admin_user_provisioned',
          actor_id: session.profileId,
          actor_email: session.email,
          actor_role: session.role,
          target_id: newProfile.id,
          ip_address: clientIp,
          user_agent: userAgent,
          metadata: { createdEmail: email, assignedRole: role, mode: 'standalone' }
        });

        return jsonResponse({
          success: true,
          message: `User provisioned for ${email} (${role.replace(/_/g, ' ')}).`,
          data: { profile: newProfile }
        });
      }
    }

    if (action === 'update_user_role' || action === 'toggle_user_active') {
      const profileId = sanitizeText(payload.profile_id, 80);
      const role = payload.role ? (sanitizeText(payload.role, 40) as UserRole) : undefined;
      const isActive = payload.is_active !== undefined ? Boolean(payload.is_active) : undefined;

      if (!profileId) {
        return jsonResponse({ success: false, error: 'Profile ID is required.', message: 'Validation error' }, 400);
      }
      if (role && !ALLOWED_ROLES.includes(role)) {
        return jsonResponse({ success: false, error: 'Invalid role selected.', message: 'Validation error' }, 400);
      }

      if (profileId === session.profileId && isActive === false) {
        return jsonResponse({ success: false, error: 'You cannot deactivate your own active Super Admin account.', message: 'Policy restriction' }, 400);
      }

      const updateFields: Record<string, any> = { updated_at: new Date().toISOString() };
      if (role) updateFields.role = role;
      if (isActive !== undefined) updateFields.is_active = isActive;

      if (isLiveSupabaseConfigured && supabaseAdmin) {
        const { data, error } = await supabaseAdmin
          .from('profiles')
          .update(updateFields)
          .eq('id', profileId)
          .select()
          .single();
        if (error) {
          return jsonResponse({ success: false, error: 'Failed to update user profile.', message: 'Database error' }, 400);
        }

        await logSecurityAudit({
          event_type: 'admin_user_updated',
          actor_id: session.profileId,
          actor_email: session.email,
          actor_role: session.role,
          target_id: profileId,
          ip_address: clientIp,
          user_agent: userAgent,
          metadata: updateFields
        });

        return jsonResponse({ success: true, message: 'User permissions updated.', data: { profile: data } });
      } else {
        const existing = mockDataStore.profiles.find((p) => p.id === profileId);
        if (!existing) {
          return jsonResponse({ success: false, error: 'User not found.', message: 'Not found' }, 404);
        }
        if (role) existing.role = role;
        if (isActive !== undefined) existing.is_active = isActive;
        return jsonResponse({ success: true, message: 'User permissions updated.', data: { profile: existing } });
      }
    }

    if (action === 'reset_password') {
      const profileId = sanitizeText(payload.profile_id, 80);
      const newPassword = typeof payload.password === 'string' ? payload.password : '';
      if (!profileId || newPassword.length < 8) {
        return jsonResponse(
          { success: false, error: 'Profile ID and a password of at least 8 characters are required.', message: 'Validation error' },
          400
        );
      }

      if (isLiveSupabaseConfigured && supabaseAdmin) {
        const { data: prof } = await supabaseAdmin.from('profiles').select('user_id, email').eq('id', profileId).single();
        if (!prof?.user_id) {
          return jsonResponse({ success: false, error: 'Auth user record not linked to profile.', message: 'Not found' }, 404);
        }
        const { error } = await supabaseAdmin.auth.admin.updateUserById(prof.user_id, { password: newPassword });
        if (error) {
          return jsonResponse({ success: false, error: error.message, message: 'Auth error' }, 400);
        }

        await logSecurityAudit({
          event_type: 'admin_password_reset',
          actor_id: session.profileId,
          actor_email: session.email,
          actor_role: session.role,
          target_id: profileId,
          ip_address: clientIp,
          user_agent: userAgent
        });
        return jsonResponse({ success: true, message: `Password updated for ${prof.email}.` });
      } else {
        const existing = mockDataStore.profiles.find((p) => p.id === profileId);
        if (!existing) {
          return jsonResponse({ success: false, error: 'User not found.', message: 'Not found' }, 404);
        }
        const crypto = await import('node:crypto');
        mockDataStore.localCredentialHashes[existing.email.toLowerCase()] = crypto
          .createHash('sha256')
          .update(newPassword)
          .digest('hex');
        return jsonResponse({ success: true, message: `Password updated for ${existing.email}.` });
      }
    }

    return jsonResponse({ success: false, error: `Unsupported action: ${action}`, message: 'Bad request' }, 400);
  } catch (err: any) {
    console.error('[Admin Users POST Error]', err);
    return jsonResponse({ success: false, error: 'Failed to manage user account.', message: 'Server error' }, 500);
  }
};
