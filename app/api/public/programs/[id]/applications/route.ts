import { createServiceSupabase } from '@/lib/supabase/server-db';
import { sendGmailMessage } from '@/lib/email/gmail';
import { checkFormTiming, checkRateLimit, clientIpFromHeaders, rateLimitResponse } from '@/lib/rate-limit.mjs';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };

function safeMessage(value: unknown) {
  const raw = typeof value === 'string' ? value : value instanceof Error ? value.message : 'unknown';
  return raw.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]').replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 120);
}

async function sendConfirmation(to: string, name: string, program: string) {
  const subject = `Pendaftaran diterima: ${program}`;
  const body = `Halo ${name},\n\nPendaftaran Anda untuk program "${program}" sudah tersimpan. Admin dan mitra penyelenggara akan meninjau pendaftaran Anda. Hasil seleksi akan disampaikan melalui email ini.\n\nSalam,\nPSA`;
  try {
    await sendGmailMessage(to, subject, body);
    return { status: 'sent' as const };
  } catch (error) {
    console.error('[public/program-applications] confirmation failed', safeMessage(error));
    return { status: 'failed' as const };
  }
}

export async function POST(request: Request, { params }: Context) {
  const db = createServiceSupabase();
  if (!db) return Response.json({ error: 'Konfigurasi server Supabase belum lengkap.' }, { status: 503 });
  const { id: programId } = await params;

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: 'Data pendaftaran tidak valid.' }, { status: 400 });
  }

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const limit = checkRateLimit('public-program-application', `${clientIpFromHeaders(request.headers)}:${email}`, { limit: 8, windowMs: 60 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit);

  const timing = checkFormTiming(input.company_fax, input.submitted_at);
  if (!timing.ok) return Response.json({ error: timing.error }, { status: 400 });

  const name = typeof input.fullName === 'string' ? input.fullName.trim() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const province = typeof input.province === 'string' ? input.province.trim() : '';
  const city = typeof input.city === 'string' ? input.city.trim() : '';
  const motivation = typeof input.motivation === 'string' ? input.motivation.trim() : '';
  if (name.length < 2 || name.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || phone.length < 8 || phone.length > 40 || province.length > 120 || city.length > 120 || motivation.length < 10 || motivation.length > 4000) {
    return Response.json({ error: 'Periksa nama, email, nomor telepon, domisili, dan motivasi pendaftaran.' }, { status: 400 });
  }

  const answers = input.answers && typeof input.answers === 'object' && !Array.isArray(input.answers) ? input.answers as Record<string, unknown> : {};
  const safeAnswers: Record<string, string> = {};
  for (const [question, answer] of Object.entries(answers).slice(0, 20)) {
    if (typeof answer === 'string' && question.length <= 120) safeAnswers[question] = answer.trim().slice(0, 1000);
  }

  const { data, error } = await db.rpc('submit_public_program_application', {
    p_program_id: programId, p_full_name: name, p_email: email, p_phone: phone,
    p_province: province, p_city: city, p_motivation: motivation, p_answers: safeAnswers,
  });
  if (error || !data?.[0]) {
    const message = typeof error?.message === 'string' ? error.message : '';
    const reason: [string, number] = error?.code === '23505' || message.includes('duplicate_program_application') ? ['Anda sudah mendaftar ke program ini dengan email tersebut.', 409]
      : message.includes('program_quota_full') ? ['Kuota program sudah penuh.', 409]
      : message.includes('application_deadline_passed') ? ['Pendaftaran program sudah ditutup.', 409]
      : message.includes('program_unavailable') ? ['Program tidak tersedia untuk pendaftaran.', 404]
      : ['Pendaftaran gagal disimpan. Coba lagi nanti.', 500];
    if (reason[1] === 500) console.error('[public/program-applications] RPC failed', safeMessage(message));
    return Response.json({ error: reason[0] }, { status: reason[1] });
  }

  const application = data[0] as { application_id: string; program_title: string; partner_name: string };
  const subject = `Pendaftaran diterima: ${application.program_title}`;
  const body = `Konfirmasi pendaftaran untuk program ${application.program_title}.`;
  const log = await db.from('follow_up_logs').insert({
    recipient_type: 'program_application', recipient_id: application.application_id, recipient_name: name,
    recipient_email: email, recipient_phone: phone, channel: 'email', category: 'status',
    subject, body, status: 'sending', created_by: null,
  }).select('id').single();

  let emailStatus: 'sent' | 'failed' | 'unknown' = 'failed';
  if (log.error || !log.data) {
    console.error('[public/program-applications] log create failed', safeMessage(log.error?.message));
  } else {
    const delivery = await sendConfirmation(email, name, application.program_title);
    emailStatus = delivery.status;
    const logged = await db.from('follow_up_logs').update({
      status: emailStatus,
      error_message: emailStatus === 'failed' ? 'Email konfirmasi gagal dikirim.' : null,
      provider_message_id: null,
      sent_at: emailStatus === 'sent' ? new Date().toISOString() : null,
    }).eq('id', log.data.id);
    if (logged.error) {
      console.error('[public/program-applications] log update failed', safeMessage(logged.error.message));
      emailStatus = 'unknown';
    }
  }

  return Response.json({ ok: true, emailStatus }, { status: 201 });
}
