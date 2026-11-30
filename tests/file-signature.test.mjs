import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesFileSignature, validateUploadedFile } from '../lib/file-signature.mjs';

function fromText(value) {
  return Uint8Array.from(Buffer.from(value, 'utf8'));
}

function concat(...parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

const validPdf = fromText('%PDF-1.7\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
const validJpeg = concat(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), fromText('JFIF'), Uint8Array.from([0xff, 0xd9]));
const validPng = concat(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]), Uint8Array.from([0, 0, 0, 13]), fromText('IHDR'), new Uint8Array(13), Uint8Array.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]));

function validWebp() {
  const bytes = new Uint8Array(24);
  bytes.set(fromText('RIFF'), 0);
  new DataView(bytes.buffer).setUint32(4, 16, true);
  bytes.set(fromText('WEBP'), 8);
  bytes.set(fromText('VP8 '), 12);
  new DataView(bytes.buffer).setUint32(16, 4, true);
  return bytes;
}

test('accepts complete signatures matching the allowed PDF and image MIME types', () => {
  assert.equal(matchesFileSignature(validPdf, 'application/pdf'), true);
  assert.equal(matchesFileSignature(validJpeg, 'image/jpeg'), true);
  assert.equal(matchesFileSignature(validPng, 'image/png'), true);
  assert.equal(matchesFileSignature(validWebp(), 'image/webp'), true);
});

test('rejects truncated files that only contain a prefix', () => {
  assert.equal(matchesFileSignature(fromText('%PDF-1.7'), 'application/pdf'), false);
  assert.equal(matchesFileSignature(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg'), false);
  assert.equal(matchesFileSignature(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]), 'image/png'), false);
  const brokenWebp = validWebp();
  new DataView(brokenWebp.buffer).setUint32(4, 999, true);
  assert.equal(matchesFileSignature(brokenWebp, 'image/webp'), false);
});

test('rejects spoofed MIME types and unsupported content', () => {
  const html = fromText('<html><body>not an image</body></html>');
  assert.equal(matchesFileSignature(html, 'image/png'), false);
  assert.equal(matchesFileSignature(html, 'application/pdf'), false);
  assert.equal(matchesFileSignature(Uint8Array.from([0xff, 0xd8, 0xff]), 'image/png'), false);
  assert.equal(matchesFileSignature(html, 'text/html'), false);
});

test('validateUploadedFile enforces size, emptiness, and signature', () => {
  assert.deepEqual(validateUploadedFile(validPdf, 'application/pdf', 10 * 1024 * 1024), { ok: true, error: null });
  assert.deepEqual(validateUploadedFile(validPdf.buffer, 'application/pdf', 10 * 1024 * 1024), { ok: true, error: null });
  assert.equal(validateUploadedFile(new Uint8Array(0), 'application/pdf', 1024).ok, false);
  assert.equal(validateUploadedFile(validPdf, 'application/pdf', 4).ok, false);
  assert.equal(validateUploadedFile(fromText('%PDF-1.7'), 'application/pdf', 1024).ok, false);
  assert.equal(validateUploadedFile(validPng, 'image/jpeg', 1024).ok, false);
});
