export function authDeliveryFailure(code, message, fallback) {
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') {
    const text = typeof message === 'string' ? message : '';
    const projectCap = /email rate limit exceeded/i.test(text);
    const cooldown = text.match(/only request this after\s+(\d+)\s+seconds?/i);
    const retryAfter = projectCap
      ? 3600
      : cooldown
        ? Math.max(1, Math.min(3600, Number(cooldown[1])))
        : code === 'over_request_rate_limit'
          ? 300
          : 60;
    const error = projectCap
      ? 'Batas email Supabase untuk seluruh project tercapai (2 email per jam). Coba lagi setelah jendela 1 jam, atau aktifkan custom SMTP.'
      : cooldown
        ? `Email ini baru saja dikirimi tautan. Tunggu ${retryAfter} detik sebelum kirim ulang.`
        : 'Batas pengiriman email Supabase tercapai. Tunggu sebentar sebelum kirim ulang.';
    return Response.json({ error, code, retryAfter }, { status: 429, headers: { 'Retry-After': String(retryAfter) } });
  }
  return Response.json({ error: `${fallback}${code ? ` Kode: ${code}.` : ''}`, code }, { status: 502 });
}
