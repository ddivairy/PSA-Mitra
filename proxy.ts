import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { requireRole as evaluateRole } from './lib/auth/role-policy.mjs';

export async function proxy(request: NextRequest) {
  // The volunteer portal is temporarily disabled; partner portal stays active.
  const volunteerPortalPath = /^\/relawan(\/|$)/.test(request.nextUrl.pathname);
  if (volunteerPortalPath && process.env.PORTAL_VOLUNTEER_ENABLED !== 'true') {
    return NextResponse.redirect(new URL('/?portal=disabled', request.url));
  }

  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // If Supabase is not configured, leave the request untouched.
  if (!supabaseUrl || !supabaseAnonKey) return response;

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const requiredRoles = path.startsWith('/admin/')
    ? ['admin']
    : path.startsWith('/mitra/')
      ? ['partner']
      : path === '/hub'
        ? ['volunteer', 'partner', 'admin', 'staf_internal', 'magang']
        : null;
  const jwtRole = typeof user?.app_metadata?.psa_role === 'string' ? user.app_metadata.psa_role : '';
  if (requiredRoles && jwtRole) {
    const decision = evaluateRole(requiredRoles, { authenticated: true, role: jwtRole, appMetadataRole: jwtRole });
    if (!decision.allowed) {
      const redirect = NextResponse.redirect(new URL('/403', request.url));
      response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
      return redirect;
    }
  }
  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
