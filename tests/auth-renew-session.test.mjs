import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renewSessionAfterPasswordChange } from '../lib/auth/renew-session.mjs';

const clientReturning = signInWithPassword => ({ auth: { signInWithPassword } });

test('sesi baru dibuat memakai email dan sandi baru', async () => {
  let received;
  const client = clientReturning(async input => { received = input; return { data: { session: {} }, error: null }; });
  assert.equal(await renewSessionAfterPasswordChange(client, 'mitra@example.test', 'sandi-baru'), true);
  assert.deepEqual(received, { email: 'mitra@example.test', password: 'sandi-baru' });
});

test('login ulang yang gagal tidak melempar error', async () => {
  assert.equal(await renewSessionAfterPasswordChange(clientReturning(async () => ({ data: { session: null }, error: new Error('gagal') })), 'a@b.test', 'x'), false);
  assert.equal(await renewSessionAfterPasswordChange(clientReturning(async () => { throw new Error('jaringan'); }), 'a@b.test', 'x'), false);
});

test('kedua route memperbarui sesi setelah sandi disimpan', () => {
  for (const name of ['complete-recovery', 'change-password-complete']) {
    const route = readFileSync(`app/api/auth/${name}/route.ts`, 'utf8');
    const saved = route.indexOf('admin.auth.admin.updateUserById(');
    const renewed = route.indexOf('await renewSessionAfterPasswordChange(session');
    assert.ok(saved > 0 && renewed > saved, name);
    assert.match(route, /reauthRequired: true/);
  }
});

test('AuthModal meminta login bila sesi gagal dibuat dan tidak memaksa redirect ke Beranda', () => {
  const modal = readFileSync('src/components/public/AuthModal.tsx', 'utf8');
  assert.equal(modal.match(/if \(result\.reauthRequired\) \{ askLoginWithNewPassword\(\); return; \}/g)?.length, 2);
  assert.doesNotMatch(modal, /router\.push\('\/'\)/);
});
