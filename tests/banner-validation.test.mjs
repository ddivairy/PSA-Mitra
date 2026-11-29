import test from 'node:test';
import assert from 'node:assert/strict';
import { isBannerActive, validateBannerInput, validateBannerLinkUrl } from '../lib/banner/validation.mjs';

const base = {
  title: 'Banner', description: 'Desk', imagePath: 'banners/a.jpg', altText: 'Alt',
  linkUrl: '/program', programId: '', sortOrder: 0, isActive: true, startsAt: '', endsAt: '',
};

test('validateBannerLinkUrl menerima path internal dan https', () => {
  assert.equal(validateBannerLinkUrl('/program').ok, true);
  assert.equal(validateBannerLinkUrl('https://example.com/x').ok, true);
});

test('validateBannerLinkUrl menolak skema berbahaya', () => {
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'http://example.com', '//evil.com']) {
    assert.equal(validateBannerLinkUrl(bad).ok, false, bad);
  }
});

test('validateBannerInput mewajibkan alt text dan jadwal valid', () => {
  assert.equal(validateBannerInput({ ...base, altText: '' }).ok, false);
  const badSchedule = validateBannerInput({ ...base, startsAt: '2026-11-28T10:00:00Z', endsAt: '2026-11-27T10:00:00Z' });
  assert.equal(badSchedule.ok, false);
});

test('isBannerActive menghormati is_active dan jadwal', () => {
  const now = new Date('2026-11-27T12:00:00Z');
  assert.equal(isBannerActive({ is_active: true, starts_at: null, ends_at: null }, now), true);
  assert.equal(isBannerActive({ is_active: false, starts_at: null, ends_at: null }, now), false);
  assert.equal(isBannerActive({ is_active: true, starts_at: '2026-11-28T00:00:00Z', ends_at: null }, now), false);
  assert.equal(isBannerActive({ is_active: true, starts_at: null, ends_at: '2026-11-26T00:00:00Z' }, now), false);
});
