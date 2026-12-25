import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');

test('complete-recovery menyimpan sandi baru dan menghapus flag sandi awal lewat service role', () => {
  const route = read('app/api/auth/complete-recovery/route.ts');
  assert.match(route, /checkRateLimit\('auth-recovery-complete'/);
  assert.match(route, /session\.auth\.getUser\(\)/);
  assert.match(route, /delete nextMetadata\.must_change_password/);
  assert.match(route, /admin\.auth\.admin\.updateUserById\(user\.id, \{ password: newPassword, app_metadata: nextMetadata \}\)/);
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
