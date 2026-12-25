import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { noStoreHeaders } from '@/lib/http/no-store.mjs';
import { checkRateLimit, clientIpFromHeaders, rateLimitResponse } from '@/lib/rate-limit.mjs';
import { buildAuthCallbackRedirect } from '@/lib/auth/site-url.mjs';

export const runtime = 'nodejs';

function safeMessage(value: unknown) {
  const raw = typeof value === 'string' ? value : value instanceof Error ? value.message : 'unknown';
  return raw.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]').replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 120);
}

export async function POST(request: Request) {
  const headers = noStoreHeaders();
  const message = 'Jika email terdaftar, instruksi reset kata sandi akan dikirim.';
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: 'Data permintaan tidak valid.' }, { status: 400, headers });
  }

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Gunakan alamat email yang valid.' }, { status: 400, headers });
  }

  const ip = clientIpFromHeaders(request.headers);
  const limit = checkRateLimit('auth-reset', `${ip}:${email}`, { limit: 4, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit, headers);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.json({ error: 'Konfigurasi autentikasi server belum lengkap.' }, { status: 503, headers });

  let redirectTo: string;
  try {
    redirectTo = buildAuthCallbackRedirect(request.url);
  } catch {
    return NextResponse.json({ error: 'Konfigurasi URL aplikasi untuk tautan autentikasi belum valid.' }, { status: 503, headers });
  }
  const supabase = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) console.error('[auth/reset-request] reset failed', safeMessage(error.message));

  return NextResponse.json({ ok: true, message }, { headers });
}
