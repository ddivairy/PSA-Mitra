import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dashboardClassFor,
  isAdminRole,
  isSuperAdminRole,
  kpiVariantFor,
  menuForRole,
  portalClassFor,
  roleLabelFor,
  workspaceRoleFor,
} from '../src/lib/workspace-navigation.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('role x menu matrix menjaga perilaku role lama', () => {
  const menus = {
    admin: menuForRole('admin'),
    super_admin: menuForRole('super_admin'),
    partner: menuForRole('partner'),
    volunteer: menuForRole('volunteer'),
    staf_internal: menuForRole('staf_internal'),
    magang: menuForRole('magang'),
  };

  const ids = Object.fromEntries(
    Object.entries(menus).map(([role, items]) => [role, items.map((item) => item.id)]),
  );

  assert.deepEqual(ids.volunteer, [
    'vol-dashboard',
    'vol-applications',
    'vol-profile',
    'public-programs',
  ]);
  assert.deepEqual(ids.partner, [
    'part-dashboard',
    'part-programs',
    'part-participants',
    'part-analytics',
    'part-organization',
    'part-settings',
  ]);
  assert.deepEqual(ids.staf_internal, []);
  assert.deepEqual(ids.magang, []);
  assert.deepEqual(ids.admin, [
    'admin-overview',
    'admin-partnerships',
    'admin-proposals',
    'admin-applications',
    'admin-analytics',
    'admin-email-followups',
    'admin-banners',
    'admin-settings',
  ]);
  assert.deepEqual(ids.super_admin, [
    'admin-overview',
    'admin-partnerships',
    'admin-proposals',
    'admin-applications',
    'admin-analytics',
    'admin-email-followups',
    'admin-banners',
    'admin-settings',
    'admin-users-activity',
  ]);
});

test('hanya super_admin yang melihat menu Pengguna & Role', () => {
  for (const role of ['admin', 'partner', 'volunteer', 'staf_internal', 'magang']) {
    const ids = menuForRole(role).map((item) => item.id);
    assert.equal(ids.includes('admin-users-activity'), false, `${role} tidak boleh melihat admin-users-activity`);
  }

  const superAdminIds = menuForRole('super_admin').map((item) => item.id);
  assert.equal(superAdminIds.includes('admin-users-activity'), true);
});

test('admin dan super_admin memakai label, KPI, dan class workspace admin', () => {
  for (const role of ['admin', 'super_admin']) {
    assert.equal(isAdminRole(role), true);
    assert.equal(workspaceRoleFor(role), 'admin');
    assert.equal(roleLabelFor(role), 'Admin PSA');
    assert.equal(kpiVariantFor(role), 'admin');
    assert.equal(portalClassFor(role), 'admin-portal');
    assert.equal(dashboardClassFor(role), 'admin-dashboard-main');
  }

  assert.equal(isSuperAdminRole('admin'), false);
  assert.equal(isSuperAdminRole('super_admin'), true);

  assert.equal(roleLabelFor('partner'), 'Mitra');
  assert.equal(roleLabelFor('volunteer'), 'Relawan');
  assert.equal(kpiVariantFor('partner'), 'partner');
  assert.equal(kpiVariantFor('volunteer'), 'volunteer');
  assert.equal(portalClassFor('partner'), '');
  assert.equal(portalClassFor('volunteer'), '');
  assert.equal(dashboardClassFor('partner'), 'partner-dashboard-main');
  assert.equal(dashboardClassFor('volunteer'), 'pt-2');
});

test('ToastProvider dipasang sekali di root layout, bukan layout publik atau portal', () => {
  const root = readFileSync(path.join(repoRoot, 'app/layout.tsx'), 'utf8');
  const publik = readFileSync(path.join(repoRoot, 'app/(publik)/layout.tsx'), 'utf8');
  const portal = readFileSync(path.join(repoRoot, 'app/(portal)/layout.tsx'), 'utf8');

  assert.match(root, /import\s*\{\s*ToastProvider\s*\}\s*from\s*['"]@\/src\/components\/ui\/Toast['"]/);
  assert.equal((root.match(/<ToastProvider>/g) || []).length, 1);
  assert.equal((root.match(/<\/ToastProvider>/g) || []).length, 1);
  assert.doesNotMatch(publik, /ToastProvider/);
  assert.doesNotMatch(portal, /ToastProvider/);
});

test('pengaturan akun admin memakai Supabase Auth tanpa endpoint partner-only', () => {
  const settings = readFileSync(path.join(repoRoot, 'src/components/admin/AdminAccountSettings.tsx'), 'utf8');
  const workspace = readFileSync(path.join(repoRoot, 'src/components/layout/WorkspaceApp.tsx'), 'utf8');

  assert.match(settings, /supabase\.auth\.updateUser/);
  assert.match(settings, /supabase\.auth\.resetPasswordForEmail/);
  assert.doesNotMatch(settings, /change-password-complete/);
  assert.match(settings, /Nama lengkap/);
  assert.match(settings, /Nomor telepon/);
  assert.match(settings, /Kirim tautan reset/);
  assert.match(workspace, /activeTab === 'admin-settings' && <AdminAccountSettings \/>/);
});

test('semua pemakai useToast berada di bawah root layout yang punya ToastProvider', () => {
  const consumers = [
    'src/components/layout/PublicNavbar.tsx',
    'src/components/admin/AdminUsersActivity.tsx',
    'src/components/partner/CreateProposalModal.tsx',
  ];

  for (const file of consumers) {
    const source = readFileSync(path.join(repoRoot, file), 'utf8');
    assert.match(source, /useToast\(\)/, `${file} harus memakai useToast`);
  }

  const root = readFileSync(path.join(repoRoot, 'app/layout.tsx'), 'utf8');
  assert.match(root, /<body>[\s\S]*<ToastProvider>[\s\S]*<AppProvider>[\s\S]*<\/AppProvider>[\s\S]*<\/ToastProvider>[\s\S]*<\/body>/);
});
