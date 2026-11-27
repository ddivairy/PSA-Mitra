import { sendGmailMessage } from './gmail';

type CredentialEmailInput = {
  to: string;
  organizationName: string;
  picName: string;
  temporaryPassword: string;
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

export function buildPartnerCredentialMessage(input: CredentialEmailInput) {
  const subject = 'Akun Mitra PSA Anda telah disetujui';
  const body = [
    `Halo ${input.picName},`,
    '',
    `Pengajuan kemitraan untuk ${input.organizationName} telah disetujui oleh tim PSA.`,
    '',
    'Berikut kredensial sementara untuk masuk ke portal mitra:',
    `Email: ${input.to}`,
    `Kata sandi sementara: ${input.temporaryPassword}`,
    '',
    'Demi keamanan, Anda wajib mengganti kata sandi saat login pertama.',
    '',
    'Jika Anda tidak merasa mengajukan kemitraan ini, abaikan email ini dan hubungi tim PSA.',
    '',
    'Salam,',
    'Tim PSA Partnership Platform',
  ].join('\n');
  return { subject, body };
}

export async function sendPartnerCredentialEmail(input: CredentialEmailInput): Promise<CredentialEmailResult> {
  const { subject, body } = buildPartnerCredentialMessage(input);

  if (!isGmailConfigured()) {
    if (process.env.NODE_ENV !== 'production') {
      console.info('[dev-email] Partner credential email (Gmail not configured)');
      console.info(`[dev-email] To: ${input.to}`);
      console.info(`[dev-email] Subject: ${subject}`);
      console.info(`[dev-email] Body:\n${body}`);
      return { status: 'prepared', providerMessageId: null, errorMessage: null };
    }
    return { status: 'failed', providerMessageId: null, errorMessage: 'Konfigurasi Gmail belum lengkap.' };
  }

  try {
    const providerMessageId = await sendGmailMessage(input.to, subject, body);
    return { status: 'sent', providerMessageId, errorMessage: null };
  } catch (error) {
    return {
      status: 'failed',
      providerMessageId: null,
      errorMessage: error instanceof Error ? error.message : 'Gagal mengirim email kredensial.',
    };
  }
}
