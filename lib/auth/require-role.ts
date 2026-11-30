import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { noStoreHeaders } from '../http/no-store.mjs';
import type { RoleOptions, RoleValue } from './role-policy.mjs';
import { requireRole as evaluateRole } from './role-policy.mjs';

export type Role = RoleValue;

type RequireRoleOptions = RoleOptions & {
  unauthenticatedMessage?: string;
  forbiddenMessage?: string;
  organizationMessage?: string;
  missingProfileStatus?: 403 | 404;
  missingProfileMessage?: string;
  profileLookupErrorMessage?: string;
  profileLookupErrorStatus?: 503 | 404;
};

export async function requireRole(allowedRoles: Role[], options: RequireRoleOptions = {}) {
  const cacheHeaders = noStoreHeaders();
  const withCacheHeaders = <T extends object>(value: T) => ({ ...value, cacheHeaders });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) {
    return withCacheHeaders({ error: 'Konfigurasi Supabase server belum lengkap.', status: 503 as const });
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const cookieStore = await cookies();
  const session = createServerClient(url, anonKey, {
    cookieOptions: { secure: isProduction, sameSite: 'lax' },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values, headers) => {
        values.forEach(({ name, value, options: cookieOptions }) => {
          cookieStore.set(name, value, { ...cookieOptions, secure: isProduction, sameSite: 'lax' });
        });
        Object.assign(cacheHeaders, headers || {});
      },
    },
  });
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user?.email) {
    return withCacheHeaders({ error: options.unauthenticatedMessage || 'Sesi Supabase tidak valid.', status: 401 as const });
  }

  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: profile, error: profileError } = await db.from('users')
    .select('id,role,name,email,org_id')
    .eq('email', user.email)
    .maybeSingle();
  if (profileError) {
    console.error('[requireRole] users lookup failed', { code: profileError.code, message: profileError.message });
    return withCacheHeaders({
      error: options.profileLookupErrorMessage || 'Gagal memverifikasi profil pengguna.',
      status: options.profileLookupErrorStatus || 503,
    });
  }
  if (!profile) {
    return withCacheHeaders({
      error: options.missingProfileMessage || 'Profil pengguna tidak ditemukan.',
      status: options.missingProfileStatus || 404,
    });
  }

  let organization: { id: string; name: string; status: string; user_id: string } | null = null;
  if (options.allowedOrganizationStatuses?.length) {
    const { data: org, error: organizationError } = await db.from('partner_organizations')
      .select('id,name,status,user_id')
      .eq('user_id', user.id)
      .in('status', options.allowedOrganizationStatuses)
      .maybeSingle();
    if (organizationError || !org) {
      if (organizationError) console.error('[requireRole] organization lookup failed', { code: organizationError.code, message: organizationError.message });
      return withCacheHeaders({
        error: options.organizationMessage || 'Organisasi mitra belum aktif atau tidak tertaut secara valid ke akun ini.',
        status: 403 as const,
      });
    }
    organization = org;
  }

  const decision = evaluateRole(allowedRoles, {
    authenticated: true,
    role: profile.role,
    appMetadataRole: user.app_metadata?.psa_role,
    organizationStatus: organization?.status,
    organizationId: organization?.id,
    profileOrgId: profile.org_id,
  }, options);

  if (!decision.allowed) {
    const organizationIssue = decision.reason === 'inactive_organization' || decision.reason === 'unlinked_organization';
    return withCacheHeaders({
      error: organizationIssue
        ? options.organizationMessage || 'Organisasi mitra belum aktif atau tidak tertaut secara valid ke akun ini.'
        : options.forbiddenMessage || 'Akses tidak diizinkan.',
      status: decision.status,
    });
  }

  return withCacheHeaders({
    db,
    user,
    profile,
    role: profile.role,
    organization,
    orgId: organization?.id,
    orgName: organization?.name,
  });
}
