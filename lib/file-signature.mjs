const PDF_PREFIX = [0x25, 0x50, 0x44, 0x46, 0x2d];
const PDF_TRAILER = Array.from('%%EOF', (char) => char.charCodeAt(0));
const JPEG_PREFIX = [0xff, 0xd8, 0xff];
const JPEG_TRAILER = [0xff, 0xd9];
const PNG_PREFIX = [137, 80, 78, 71, 13, 10, 26, 10];
const PNG_TRAILER = [0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
const RIFF = [0x52, 0x49, 0x46, 0x46];
const WEBP = [0x57, 0x45, 0x42, 0x50];

function startsWith(bytes, prefix) {
  if (bytes.length < prefix.length) return false;
  return prefix.every((value, index) => bytes[index] === value);
}

function endsWith(bytes, suffix) {
  if (bytes.length < suffix.length) return false;
  const offset = bytes.length - suffix.length;
  return suffix.every((value, index) => bytes[offset + index] === value);
}

function includesNearEnd(bytes, sequence, windowSize = 2048) {
  const start = Math.max(0, bytes.length - windowSize);
  for (let index = bytes.length - sequence.length; index >= start; index -= 1) {
    let matched = true;
    for (let offset = 0; offset < sequence.length; offset += 1) {
      if (bytes[index + offset] !== sequence[offset]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}

function toBytes(value) {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return null;
}

export function matchesFileSignature(bytes, contentType) {
  const data = toBytes(bytes);
  if (!data || data.length < 4) return false;

  if (contentType === 'application/pdf') {
    return startsWith(data, PDF_PREFIX) && includesNearEnd(data, PDF_TRAILER);
  }
  if (contentType === 'image/jpeg') {
    return startsWith(data, JPEG_PREFIX) && endsWith(data, JPEG_TRAILER);
  }
  if (contentType === 'image/png') {
    return startsWith(data, PNG_PREFIX) && endsWith(data, PNG_TRAILER);
  }
  if (contentType === 'image/webp') {
    if (!startsWith(data, RIFF) || !startsWith(data.subarray(8, 12), WEBP) || data.length < 20) return false;
    const declared = (data[4] | (data[5] << 8) | (data[6] << 16) | (data[7] << 24)) >>> 0;
    return declared === data.length - 8;
  }
  return false;
}

export function validateUploadedFile(bytes, contentType, maxBytes) {
  const data = toBytes(bytes);
  if (!data || data.length < 1) return { ok: false, error: 'Berkas tidak valid.' };
  if (Number.isFinite(maxBytes) && maxBytes > 0 && data.length > maxBytes) {
    return { ok: false, error: 'Ukuran berkas melebihi batas yang diizinkan.' };
  }
  if (!matchesFileSignature(data, contentType)) {
    return { ok: false, error: 'Isi berkas tidak sesuai dengan format yang diizinkan.' };
  }
  return { ok: true, error: null };
}
