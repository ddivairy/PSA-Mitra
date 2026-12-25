import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');

test('complete-recovery menyimpan sandi baru dan menghapus flag sandi awal lewat service role', () => {
  const route = read('app/api/auth/complete-recovery/route.ts');
  assert.match(route, /checkRateLimit\('auth-recovery-complete'/);
  assert.match(route, /session\.auth\.getUser\(\)/);
  assert.match(route, /admin\.auth\.admin\.updateUserById\(user\.id, \{ password: newPassword, app_metadata: \{ must_change_password: false \} \}\)/);
});

test('flag sandi awal dimatikan eksplisit karena Supabase menggabungkan app_metadata', () => {
  for (const name of ['complete-recovery', 'change-password-complete']) {
    const route = read(`app/api/auth/${name}/route.ts`);
    assert.match(route, /app_metadata: \{ must_change_password: false \}/, name);
    assert.doesNotMatch(route, /delete \w+\.must_change_password/, name);
  }
});

test('AuthModal memakai complete-recovery pada mode recovery_password', () => {
  const modal = read('src/components/public/AuthModal.tsx');
  assert.match(modal, /fetch\('\/api\/auth\/complete-recovery'/);
  assert.doesNotMatch(modal, /supabase\.auth\.updateUser\(\{ password: newPassword \}\)/);
});

test('approval dan dokumentasi admin menjelaskan tautan one-time tanpa password sementara', () => {
  const approval = read('app/api/admin/partnership-applications/[id]/route.ts');
  assert.match(approval, /inviteUserByEmail/);
  assert.match(approval, /resetPasswordForEmail/);
  const adminDoc = read('docs/admin.md');
  assert.match(adminDoc, /Tidak ada kata sandi sementara/);
});

test('admin Mitra menyediakan kirim ulang setup password per mitra termasuk data lama', () => {
  const ui = read('src/components/admin/AdminIntakeReview.tsx');
  assert.match(ui, /Kirim ulang setup password/);
  assert.match(ui, /sendPartnerSetupLink/);
  assert.match(ui, /approvedPartnerFor/);
  const api = read('app/api/admin/partners/[id]/account/route.ts');
  assert.match(api, /resetPasswordForEmail/);
  assert.match(api, /must_change_password: true/);
  assert.match(api, /account_status: 'created'/);
});

test('tautan auth tidak lagi dibangun dari request.url mentah', () => {
  for (const path of [
    'app/api/admin/partnership-applications/[id]/route.ts',
    'app/api/admin/partners/[id]/account/route.ts',
    'app/api/auth/reset-request/route.ts',
  ]) {
    const source = read(path);
    assert.match(source, /buildAuthCallbackRedirect\(request\.url\)/);
    assert.doesNotMatch(source, /new URL\(`\/auth\/callback\?next=/);
  }
});

test('error invite dan recovery admin menyertakan kode Supabase Auth dan menangani rate limit', () => {
  for (const path of [
    'app/api/admin/partnership-applications/[id]/route.ts',
    'app/api/admin/partners/[id]/account/route.ts',
  ]) {
    const source = read(path);
    assert.match(source, /function authErrorCode\(/);
    assert.match(source, /authDeliveryFailure\(/);
  }
  const helper = read('lib/auth/delivery-error.mjs');
  assert.match(helper, /over_email_send_rate_limit/);
  assert.match(helper, /Kode: \$\{code\}/);
});

test('AuthUIProvider memulihkan sesi recovery dari hash dan menampilkan error tautan', () => {
  const provider = read('src/components/layout/AuthUIProvider.tsx');
  assert.match(provider, /parseAuthHash\(window\.location\.hash\)/);
  assert.match(provider, /setSession\(\{ access_token: parsed\.accessToken, refresh_token: parsed\.refreshToken \}\)/);
  assert.match(provider, /setMode\('recovery_password'\)/);
  assert.match(provider, /authQuery === 'reset-error'/);
  const modal = read('src/components/public/AuthModal.tsx');
  assert.match(modal, /initialError\?: string/);
  assert.match(modal, /setErrorMsg\(initialError\)/);
});
