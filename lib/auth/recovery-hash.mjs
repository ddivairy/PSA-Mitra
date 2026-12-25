export function parseAuthHash(rawHash) {
  const value = typeof rawHash === 'string' ? rawHash.replace(/^#/, '') : '';
  if (!value) return { kind: 'none' };
  const params = new URLSearchParams(value);
  const error = params.get('error');
  if (error) {
    return {
      kind: 'error',
      error,
      code: params.get('error_code') || '',
      description: params.get('error_description') || '',
    };
  }
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (!accessToken || !refreshToken) return { kind: 'none' };
  return {
    kind: 'recovery',
    accessToken,
    refreshToken,
    type: params.get('type') || '',
  };
}
