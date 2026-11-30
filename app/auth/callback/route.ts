import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { strictSafeNext } from '@/lib/auth/safe-next.mjs';
import { noStoreHeaders } from '@/lib/http/no-store.mjs';

const isProduction = process.env.NODE_ENV === 'production';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const redirectTo = strictSafeNext(request.nextUrl.searchParams.get('next'), request.url);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!code || !url || !anon) {
    return NextResponse.redirect(new URL('/', request.url), { headers: noStoreHeaders() });
  }

  const response = NextResponse.redirect(new URL(redirectTo, request.url), { headers: noStoreHeaders() });
  const store = await cookies();
  const supabase = createServerClient(url, anon, {
    cookieOptions: { secure: isProduction, sameSite: 'lax' },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (items, headers) => {
        items.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, { ...options, secure: isProduction, sameSite: 'lax' });
        });
        for (const [key, value] of Object.entries(headers || {})) response.headers.set(key, value);
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL('/?auth=reset-error', request.url), { headers: noStoreHeaders() });
  }
  return response;
}
