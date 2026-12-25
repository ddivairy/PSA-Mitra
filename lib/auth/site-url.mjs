const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

export function resolveAuthRedirectOrigin(requestUrl) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    let parsed;
    try {
      parsed = new URL(configured);
    } catch {
      throw new Error('NEXT_PUBLIC_APP_URL tidak valid.');
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.pathname !== '/' || parsed.search || parsed.hash) {
      throw new Error('NEXT_PUBLIC_APP_URL harus berupa origin penuh tanpa path atau query.');
    }
    if (process.env.NODE_ENV === 'production' && (parsed.protocol !== 'https:' || LOCAL_HOSTNAMES.has(parsed.hostname))) {
      throw new Error('NEXT_PUBLIC_APP_URL produksi harus HTTPS dan bukan localhost.');
    }
    return parsed.origin;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('NEXT_PUBLIC_APP_URL wajib diisi untuk tautan autentikasi produksi.');
  }
  try {
    return new URL(requestUrl).origin;
  } catch {
    throw new Error('URL permintaan tidak valid.');
  }
}

export function buildAuthCallbackRedirect(requestUrl) {
  return `${resolveAuthRedirectOrigin(requestUrl)}/auth/callback?next=${encodeURIComponent('/?auth=recovery')}`;
}
