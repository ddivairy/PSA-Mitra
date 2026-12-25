import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { renewSessionAfterPasswordChange } from '@/lib/auth/renew-session.mjs';
import { noStoreHeaders } from '@/lib/http/no-store.mjs';
import { requireRole as evaluateRole } from '@/lib/auth/role-policy.mjs';
import { checkRateLimit, clientIpFromHeaders, rateLimitResponse } from '@/lib/rate-limit.mjs';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const cacheHeaders = noStoreHeaders();
  const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: cacheHeaders });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !key) return json({ error: 'Konfigurasi server belum lengkap.' }, 503);
  const limit = checkRateLimit('auth-password-complete', clientIpFromHeaders(request.headers), { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit, cacheHeaders);
  const isProduction = process.env.NODE_ENV === 'production';
  const store = await cookies();
  const session = createServerClient(url, anon, {
    cookieOptions: { secure: isProduction, sameSite: 'lax' },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (items, headers) => {
        items.forEach(({ name, value, options }) => store.set(name, value, { ...options, secure: isProduction, sameSite: 'lax' }));
        Object.assign(cacheHeaders, headers || {});
      },
    },
  });
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user) return json({ error: 'Sesi tidak valid.' }, 401);
  if (!evaluateRole(['partner'], { authenticated: true, role: user.app_metadata?.psa_role, appMetadataRole: user.app_metadata?.psa_role }).allowed) return json({ error: 'Hanya akun mitra yang dapat memperbarui status sandi awal.' }, 403);
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return json({ error: 'Data perubahan sandi tidak valid.' }, 400);
  }
  const oldPassword = typeof input.oldPassword === 'string' ? input.oldPassword : '';
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
  if (!oldPassword || newPassword.length < 8) return json({ error: 'Masukkan sandi lama dan sandi baru minimal 8 karakter.' }, 400);
  const verifier = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const verified = await verifier.auth.signInWithPassword({ email: user.email!, password: oldPassword });
  if (verified.error || verified.data.user?.id !== user.id) return json({ error: 'Kata sandi lama tidak sesuai.' }, 401);
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  // Supabase menggabungkan app_metadata, jadi flag harus dikirim sebagai false. Key yang hanya dihilangkan tetap bernilai lama.
  const { data, error: updateError } = await admin.auth.admin.updateUserById(user.id, { password: newPassword, app_metadata: { must_change_password: false } });
  if (updateError || !data.user) return json({ error: 'Gagal menandai sandi awal telah diganti.' }, 500);
  // Ganti sandi lewat admin API mencabut semua sesi user, jadi sesi baru harus dibuat di sini.
  const renewed = await renewSessionAfterPasswordChange(session, user.email!, newPassword);
  return json(renewed ? { ok: true } : { ok: true, reauthRequired: true });
}
