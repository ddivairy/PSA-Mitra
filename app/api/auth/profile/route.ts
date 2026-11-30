import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { noStoreHeaders } from '@/lib/http/no-store.mjs';
import { requireRole as evaluateRole } from '@/lib/auth/role-policy.mjs';

export const runtime = 'nodejs';

export async function GET() {
  const cacheHeaders = noStoreHeaders();
  const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: cacheHeaders });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return json({ error: 'Konfigurasi autentikasi server belum lengkap.' }, 503);

  const isProduction = process.env.NODE_ENV === 'production';
  const cookieStore = await cookies();
  const sessionClient = createServerClient(url, anonKey, {
    cookieOptions: { secure: isProduction, sameSite: 'lax' },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values, headers) => {
        values.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, { ...options, secure: isProduction, sameSite: 'lax' });
        });
        Object.assign(cacheHeaders, headers || {});
      },
    },
  });
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user?.email) return json({ error: 'Sesi Supabase tidak valid.' }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: existing, error: lookupError } = await admin.from('users').select('role,name,email,phone,verified,org_id').eq('email', user.email).maybeSingle();
  if (lookupError) {
    console.error('[/api/auth/profile] users lookup failed', { code: lookupError.code, message: lookupError.message });
    return json({ error: 'Gagal membaca profil PSA.' }, 500);
  }
  if (existing) {
    const decision = evaluateRole([existing.role], {
      authenticated: true,
      role: existing.role,
      appMetadataRole: user.app_metadata?.psa_role,
    }, { requireMatchingMetadata: ['admin', 'super_admin', 'partner'].includes(existing.role) });
    if (!decision.allowed) {
      if (['admin', 'super_admin'].includes(existing.role)) return json({ error: 'Akun admin belum diotorisasi oleh administrator Supabase.' }, 403);
      if (existing.role === 'partner') return json({ error: 'Akun mitra belum diotorisasi oleh administrator PSA.' }, 403);
      return json({ error: 'Profil PSA belum dibuat dan diotorisasi oleh administrator.' }, 403);
    }
    let organization = null;
    if (existing.role === 'partner') {
      const { data, error: orgError } = await admin.from('partner_organizations').select('*').eq('user_id', user.id).maybeSingle();
      if (orgError) console.error('[/api/auth/profile] organization lookup failed', { code: orgError.code, message: orgError.message });
      if (orgError || !data || !['approved','revision_required','submitted','under_review'].includes(data.status) || data.user_id !== user.id) return json({ error: 'Profil organisasi mitra belum aktif atau tidak tertaut.' }, 403);
      organization = data;
    }
    return json({ role: existing.role, profile: { id: user.id, name: existing.name, email: existing.email, phone: existing.phone || '', role: existing.role, verified: existing.verified, orgId: existing.org_id || undefined }, organization, mustChangePassword: user.app_metadata?.must_change_password === true });
  }
  return json({ error: 'Profil PSA belum dibuat dan diotorisasi oleh administrator.' }, 403);
}
