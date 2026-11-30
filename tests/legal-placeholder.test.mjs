import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const legalFiles = [
  'content/legal/kebijakan-privasi.md',
  'content/legal/ketentuan-penggunaan.md',
];

test('legal documents do not contain placeholder text', () => {
  for (const file of legalFiles) {
    const source = readFileSync(join(process.cwd(), file), 'utf8');
    assert.equal(source.includes('«ISI'), false, `Placeholder ditemukan di ${file}`);
  }
});

test('legal documents declare version 1.0 and the data contact email', () => {
  for (const file of legalFiles) {
    const source = readFileSync(join(process.cwd(), file), 'utf8');
    assert.match(source, /Versi:?\s*1\.0/);
    assert.match(source, /psa\.smarthq@gmail\.com/);
  }
});
