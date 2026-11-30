import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseMarkdown } from './markdown.mjs';

const documents = {
  privacy: 'kebijakan-privasi.md',
  terms: 'ketentuan-penggunaan.md',
} as const;

export type LegalDocumentKey = keyof typeof documents;

export function readLegalDocument(key: LegalDocumentKey) {
  return parseMarkdown(readFileSync(join(process.cwd(), 'content', 'legal', documents[key]), 'utf8'));
}
