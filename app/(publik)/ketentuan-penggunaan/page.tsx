import type { Metadata } from 'next';
import { readLegalDocument } from '@/lib/legal/content';
import { LegalArticle } from '@/src/components/legal/LegalArticle';

export const metadata: Metadata = {
  title: 'Ketentuan Penggunaan',
  description: 'Ketentuan penggunaan PSA Partnership Platform mengenai pengajuan kemitraan, akun, program, tanggung jawab, dan penyelesaian sengketa.',
};

export default function KetentuanPenggunaanPage() {
  return <LegalArticle content={readLegalDocument('terms')} />;
}
