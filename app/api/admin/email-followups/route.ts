import { requirePsaAdmin } from '@/lib/supabase/server-admin';
import { sendGmailMessage } from '@/lib/email/gmail';
import { checkRateLimit, clientIpFromHeaders, rateLimitResponse } from '@/lib/rate-limit.mjs';

export const runtime = 'nodejs';
const categories = ['status', 'revision', 'approval', 'program_reminder', 'selection'];

function safeMessage(value: unknown) {
  const raw = typeof value === 'string' ? value : value instanceof Error ? value.message : 'unknown';
  return raw.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]').replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 120);
}

function safeCode(value: unknown) {
  if (value && typeof value === 'object') {
    const candidate = (value as { code?: unknown }).code;
    if (typeof candidate === 'string' || typeof candidate === 'number') return String(candidate).slice(0, 40);
  }
  return 'unknown';
}

export async function GET() {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  const [partners, apps, volunteers, programApplications, logs] = await Promise.all([
    auth.db.from('partner_organizations').select('id,name,pic_name,pic_email,pic_phone,status').order('name'),
    auth.db.from('partnership_applications').select('id,organization_name,pic_name,pic_email,pic_phone,status').order('created_at', { ascending: false }),
    auth.db.from('volunteer_registrations').select('id,full_name,email,phone,status').order('created_at', { ascending: false }),
    auth.db.from('volunteer_applications').select('id,volunteer_name,volunteer_email,volunteer_phone,status,program_title').order('submitted_at', { ascending: false }),
    auth.db.from('follow_up_logs').select('*').order('created_at', { ascending: false }).limit(100),
  ]);
  if (partners.error || apps.error || volunteers.error || programApplications.error || logs.error) {
    console.error('[admin/followups] load failed', safeCode(partners.error || apps.error || volunteers.error || programApplications.error || logs.error));
    return Response.json({ error: 'Gagal memuat data follow-up.' }, { status: 500 });
  }
  const recipients = [
    ...(apps.data || []).map(x => ({ id: x.id, type: 'partner_application', name: x.organization_name, pic_name: x.pic_name, email: x.pic_email, phone: x.pic_phone, status: x.status })),
    ...(volunteers.data || []).map(x => ({ id: x.id, type: 'volunteer_registration', name: x.full_name, pic_name: x.full_name, email: x.email, phone: x.phone, status: x.status })),
    ...(programApplications.data || []).map(x => ({ id: x.id, type: 'program_application', name: x.volunteer_name, pic_name: x.volunteer_name, email: x.volunteer_email, phone: x.volunteer_phone, status: x.status, program: x.program_title })),
    ...(partners.data || []).map(x => ({ id: x.id, type: 'partner_application', name: x.name, pic_name: x.pic_name, email: x.pic_email, phone: x.pic_phone, status: x.status })),
  ];
  return Response.json({
    recipients,
    logs: logs.data,
    gmailConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REFRESH_TOKEN && process.env.GMAIL_FROM),
  });
}

export async function POST(request: Request) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  const limit = checkRateLimit('admin-followups', clientIpFromHeaders(request.headers), { limit: 30, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit);

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: 'Payload tidak valid.' }, { status: 400 });
  }

  const id = typeof input.recipientId === 'string' ? input.recipientId : '';
  const requestedType = input.recipientType === 'volunteer_registration' ? 'volunteer_registration' : input.recipientType === 'program_application' ? 'program_application' : 'partner_application';
  const type = requestedType === 'program_application' ? 'program_application' : requestedType;
  const channel = input.channel === 'whatsapp' ? 'whatsapp' : 'email';
  const category = typeof input.category === 'string' ? input.category : '';
  const subject = typeof input.subject === 'string' ? input.subject.trim() : '';
  const body = typeof input.body === 'string' ? input.body.trim() : '';
  if (!id || !categories.includes(category) || !body || body.length > 10000 || (channel === 'email' && (!subject || subject.length > 200))) {
    return Response.json({ error: 'Penerima, kategori, subject, dan isi pesan wajib diisi.' }, { status: 400 });
  }

  let recipient: { name: string; pic_name: string; email: string; phone: string } | null = null;
  if (type === 'volunteer_registration') {
    const { data } = await auth.db.from('volunteer_registrations').select('full_name,email,phone').eq('id', id).maybeSingle();
    if (data) recipient = { name: data.full_name, pic_name: data.full_name, email: data.email, phone: data.phone };
  } else if (type === 'program_application') {
    const { data } = await auth.db.from('volunteer_applications').select('volunteer_name,volunteer_email,volunteer_phone').eq('id', id).maybeSingle();
    if (data) recipient = { name: data.volunteer_name, pic_name: data.volunteer_name, email: data.volunteer_email, phone: data.volunteer_phone };
  } else {
    const { data } = await auth.db.from('partnership_applications').select('organization_name,pic_name,pic_email,pic_phone').eq('id', id).maybeSingle();
    if (data) recipient = { name: data.organization_name, pic_name: data.pic_name, email: data.pic_email, phone: data.pic_phone };
    else {
      const partner = await auth.db.from('partner_organizations').select('name,pic_name,pic_email,pic_phone').eq('id', id).maybeSingle();
      if (partner.data) recipient = { name: partner.data.name, pic_name: partner.data.pic_name, email: partner.data.pic_email, phone: partner.data.pic_phone };
    }
  }
  if (!recipient) return Response.json({ error: 'Penerima tidak ditemukan.' }, { status: 404 });

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient.email);
  const phone = recipient.phone.replace(/\D/g, '').replace(/^0/, '62');
  if (channel === 'email' && !validEmail) return Response.json({ error: 'Email penerima tidak valid.' }, { status: 400 });
  if (channel === 'whatsapp' && !phone) return Response.json({ error: 'Nomor WhatsApp penerima tidak valid.' }, { status: 400 });

  const insert = await auth.db.from('follow_up_logs').insert({
    recipient_type: type, recipient_id: id, recipient_name: recipient.name, recipient_email: recipient.email, recipient_phone: recipient.phone,
    channel, category, subject: channel === 'email' ? subject : null, body,
    status: channel === 'whatsapp' ? 'prepared' : 'sending', created_by: auth.user.id,
  }).select('*').single();
  if (insert.error || !insert.data) {
    console.error('[admin/followups] log create failed', safeCode(insert.error));
    return Response.json({ error: 'Gagal mencatat follow-up.' }, { status: 500 });
  }
  if (channel === 'whatsapp') return Response.json({ log: insert.data, whatsappUrl: `https://wa.me/${phone}?text=${encodeURIComponent(body)}` });

  let status: 'sent' | 'failed' = 'failed';
  let providerMessageId: string | null = null;
  let errorMessage: string | null = 'Email gagal dikirim.';
  try {
    providerMessageId = await sendGmailMessage(recipient.email, subject, body);
    status = 'sent';
    errorMessage = null;
  } catch (error) {
    console.error('[admin/followups] email failed', safeMessage(error));
  }

  const updated = await auth.db.from('follow_up_logs').update({
    status, provider_message_id: providerMessageId, error_message: errorMessage,
    sent_at: status === 'sent' ? new Date().toISOString() : null,
  }).eq('id', insert.data.id).select('*').single();
  if (updated.error) {
    console.error('[admin/followups] log update failed', safeCode(updated.error));
    return Response.json({ error: 'Status hasil kirim gagal disimpan.', logId: insert.data.id }, { status: 500 });
  }
  return Response.json(
    { log: updated.data, ...(status === 'failed' ? { error: 'Email gagal dikirim. Periksa konfigurasi pengiriman.' } : {}) },
    { status: status === 'sent' ? 200 : 502 },
  );
}
