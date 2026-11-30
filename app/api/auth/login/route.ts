import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { noStoreHeaders } from '@/lib/http/no-store.mjs';
import { checkRateLimit, clientIpFromHeaders, rateLimitResponse } from '@/lib/rate-limit.mjs';

export const runtime = 'nodejs';

function safeMessage(value: unknown) {
  const raw = typeof value === 'string' ? value : value instanceof Error ? value.message : 'unknown';
  return raw.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]').replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 120);
}

export async function POST(request: Request) {
  const headers = noStoreHeaders();
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: 'Data login tidak valid.' }, { status: 400, headers });
  }

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  if (!email || !password || email.length > 254 || password.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Email dan kata sandi wajib diisi.' }, { status: 400, headers });
  }

  const ip = clientIpFromHeaders(request.headers);
  const limit = checkRateLimit('auth-login', `${ip}:${email}`, { limit: 8, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit, headers);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.json({ error: 'Konfigurasi autentikasi server belum lengkap.' }, { status: 503, headers });

  const isProduction = process.env.NODE_ENV === 'production';
  const response = NextResponse.json({ ok: true }, { headers });
  const store = await cookies();
  const supabase = createServerClient(url, anon, {
    cookieOptions: { secure: isProduction, sameSite: 'lax' },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (items, cookieHeaders) => {
        items.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, { ...options, secure: isProduction, sameSite: 'lax' });
        });
        for (const [key, value] of Object.entries(cookieHeaders || {})) response.headers.set(key, value);
      },
    },
  });

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const invalid = /invalid login credentials|invalid_grant|email not confirmed/i.test(error.message);
    console.error('[auth/login] sign-in failed', safeMessage(error.message));
    return NextResponse.json(
      { error: invalid ? 'Email atau kata sandi tidak sesuai.' : 'Login belum dapat diproses. Coba lagi nanti.' },
      { status: invalid ? 401 : 502, headers },
    );
  }
  return response;
}
