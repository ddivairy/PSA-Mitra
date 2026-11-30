import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hasLegalConsent, LEGAL_VERSION, LEGAL_CONTACT_EMAIL } from '../lib/legal/consent.mjs';
import { parseMarkdown } from '../lib/legal/markdown.mjs';

test('legal consent metadata is pinned', () => {
  assert.equal(LEGAL_VERSION, '1.0');
  assert.equal(LEGAL_CONTACT_EMAIL, 'psa.smarthq@gmail.com');
});

test('hasLegalConsent accepts only affirmative values', () => {
  assert.equal(hasLegalConsent(true), true);
  assert.equal(hasLegalConsent('true'), true);
  assert.equal(hasLegalConsent(' TRUE '), true);
  assert.equal(hasLegalConsent(false), false);
  assert.equal(hasLegalConsent('on'), false);
  assert.equal(hasLegalConsent('1'), false);
  assert.equal(hasLegalConsent(null), false);
  assert.equal(hasLegalConsent(undefined), false);
});

test('markdown parser extracts unique section ids and table rows', () => {
  const source = readFileSync(join(process.cwd(), 'content/legal/kebijakan-privasi.md'), 'utf8');
  const parsed = parseMarkdown(source);
  assert.match(parsed.title, /^Kebijakan Privasi/);
  assert.ok(parsed.headings.length > 0);
  assert.equal(new Set(parsed.headings.map((heading) => heading.id)).size, parsed.headings.length);
  assert.ok(parsed.blocks.some((block) => block.type === 'table' && block.rows.length > 0));
});

test('markdown parser renders bold emphasis without HTML injection', () => {
  const parsed = parseMarkdown('# Judul\n\nIni **penting** dan biasa.');
  assert.equal(parsed.blocks[1].type, 'paragraph');
  assert.equal(parsed.blocks[1].text, 'Ini **penting** dan biasa.');
});
