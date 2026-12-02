import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PORTAL_PATHS,
  dashboardTabForRole,
  defaultTabForRole,
  pathForTab,
  portalTabReducer,
  tabFromPath,
} from '../src/lib/portal-tabs.mjs';

test('round-trip tab -> path -> tab untuk semua tab', () => {
  for (const [tab, path] of Object.entries(PORTAL_PATHS)) {
    assert.equal(pathForTab(tab), path, `path untuk ${tab}`);
    assert.equal(tabFromPath(path), tab, `tab untuk ${path}`);
  }
});

test('alias lama tetap dipetakan ke tab kanonik', () => {
  assert.equal(tabFromPath('/admin/proposal'), 'admin-proposals');
  assert.equal(tabFromPath('/admin/audit'), 'admin-users-activity');
  assert.equal(tabFromPath('/admin/pengaturan-akun'), 'admin-settings');
});

test('path tidak dikenal mengembalikan null', () => {
  assert.equal(tabFromPath('/admin/tidak-ada'), null);
  assert.equal(tabFromPath('/'), null);
});

test('perubahan route mengikuti pathname', () => {
  const state = { path: PORTAL_PATHS['admin-overview'], tab: 'admin-overview', role: 'admin' };
  const next = portalTabReducer(state, {
    type: 'ROUTE_CHANGED',
    pathname: PORTAL_PATHS['admin-banners'],
    role: 'admin',
  });
  assert.equal(next.path, PORTAL_PATHS['admin-banners']);
  assert.equal(next.tab, 'admin-banners');
});

test('refresh data workspace tidak mengubah tab aktif', () => {
  const state = { path: PORTAL_PATHS['admin-proposals'], tab: 'admin-proposals', role: 'admin' };
  const next = portalTabReducer(state, { type: 'WORKSPACE_REFRESH_DONE' });
  assert.equal(next, state);
  assert.equal(next.tab, 'admin-proposals');
});

test('default tab per role mengarah ke dashboard yang benar', () => {
  assert.equal(defaultTabForRole('admin'), 'admin-overview');
  assert.equal(defaultTabForRole('super_admin'), 'admin-overview');
  assert.equal(defaultTabForRole('partner'), 'part-dashboard');
  assert.equal(defaultTabForRole('volunteer'), 'vol-dashboard');
  assert.equal(defaultTabForRole('public'), null);
});

test('target brand Portal PSA adalah dashboard utama per role', () => {
  assert.equal(dashboardTabForRole('admin'), 'admin-dashboard');
  assert.equal(dashboardTabForRole('super_admin'), 'admin-dashboard');
  assert.equal(dashboardTabForRole('partner'), 'part-dashboard');
  assert.equal(dashboardTabForRole('volunteer'), 'vol-dashboard');
  assert.equal(dashboardTabForRole('public'), null);
});
