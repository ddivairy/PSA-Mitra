import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { requireRole as evaluateRole } from './lib/auth/role-policy.mjs';
import { applyNoStoreHeaders, isOversizedContentLength, uploadLimitForPath } from './lib/http/no-store.mjs';

const isDevelopment = process.env.NODE_ENV === 'development';
const isProduction = process.env.NODE_ENV === 'production';

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://images.unsplash.com https://*.supabase.co",
  "media-src 'self' blob:",
  "connect-src 'self' https://*.supabase.co",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const securityHeaders: Record<string, string> = {
  'Content-Security-Policy': contentSecurityPolicy,
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), autoplay=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
};

const cookieOptions = { secure: isProduction, sameSite: 'lax' as const };

function harden<T extends NextResponse>(response: T): T {
  applyNoStoreHeaders(response.headers, securityHeaders);
  return response;
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (request.method === 'POST') {
    const limit = uploadLimitForPath(path);
    if (isOversizedContentLength(request.headers.get('content-length'), limit)) {
      return harden(NextResponse.json({ error: 'Ukuran permintaan melebihi batas yang diizinkan.' }, { status: 413 }));
    }
  }

  if (/^\/relawan(\/|$)/.test(path) && process.env.PORTAL_VOLUNTEER_ENABLED !== 'true') {
    return harden(NextResponse.redirect(new URL('/?portal=disabled', request.url)));
  }

  let response = harden(NextResponse.next({ request }));

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return response;

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = harden(NextResponse.next({ request }));
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, { ...options, ...cookieOptions });
        });
        for (const [key, value] of Object.entries(headers || {})) response.headers.set(key, value);
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  const requiredRoles = path.startsWith('/admin/')
    ? ['admin', 'super_admin']
    : path.startsWith('/mitra/')
      ? ['partner']
      : path === '/hub'
        ? ['volunteer', 'partner', 'admin', 'super_admin', 'staf_internal', 'magang']
        : null;

  if (requiredRoles) {
    const jwtRole = typeof user?.app_metadata?.psa_role === 'string' ? user.app_metadata.psa_role : '';
    const decision = evaluateRole(requiredRoles, {
      authenticated: Boolean(user),
      role: jwtRole,
      appMetadataRole: jwtRole,
    });
    if (!decision.allowed) {
      const redirect = NextResponse.redirect(new URL('/403', request.url));
      response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
      return harden(redirect);
    }
  }
  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
