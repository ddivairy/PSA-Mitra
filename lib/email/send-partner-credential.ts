import { sendGmailMessage } from './gmail';

type CredentialEmailInput = {
  to: string;
  organizationName: string;
  picName: string;
};

type CredentialEmailResult = {
  status: 'sent' | 'prepared' | 'failed';
  providerMessageId: string | null;
  errorMessage: string | null;
};

export function isGmailConfigured() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, GMAIL_FROM } = process.env;
  return Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET && GOOGLE_REFRESH_TOKEN && GMAIL_FROM);
}

function safeDetail(error: unknown) {
  const raw = error instanceof Error ? error.message : 'unknown';
  return raw
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .slice(0, 120);
}

export function buildPartnerCredentialMessage(input: CredentialEmailInput) {
  const subject = 'Akun Mitra PSA Anda telah disetujui';
  const body = [
    `Halo ${input.picName},`,
    '',
    `Pengajuan kemitraan untuk ${input.organizationName} telah disetujui oleh tim PSA.`,
    '',
    'Akun portal mitra Anda sudah disiapkan. Supabase akan mengirim tautan akses one-time ke email ini.',
    'Buka tautan tersebut untuk mengakses portal dan membuat kata sandi Anda sendiri.',
    '',
    'Jika tautan tidak diterima dalam beberapa menit, periksa folder spam atau hubungi tim PSA.',
    'Jika Anda tidak merasa mengajukan kemitraan ini, abaikan email ini.',
    '',
    'Salam,',
    'Tim PSA Partnership Platform',
  ].join('\n');
  return { subject, body };
}

export async function sendPartnerCredentialEmail(input: CredentialEmailInput): Promise<CredentialEmailResult> {
  const { subject, body } = buildPartnerCredentialMessage(input);
  return sendPartnerNotice(input.to, subject, body);
}

export async function sendPartnerNotice(to: string, subject: string, body: string): Promise<CredentialEmailResult> {
  if (!isGmailConfigured()) {
    if (process.env.NODE_ENV !== 'production') console.info('[email] Gmail not configured, partner notice prepared');
    return {
      status: 'prepared',
      providerMessageId: null,
      errorMessage: 'Konfigurasi Gmail belum lengkap.',
    };
  }

  try {
    const providerMessageId = await sendGmailMessage(to, subject, body);
    return { status: 'sent', providerMessageId, errorMessage: null };
  } catch (error) {
    console.error('[email] Partner notice failed', safeDetail(error));
    return {
      status: 'failed',
      providerMessageId: null,
      errorMessage: 'Email pemberitahuan gagal dikirim.',
    };
  }
}
