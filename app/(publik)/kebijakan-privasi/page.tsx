import type { Metadata } from 'next';
import { readLegalDocument } from '@/lib/legal/content';
import { LegalArticle } from '@/src/components/legal/LegalArticle';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi',
  description: 'Kebijakan privasi PSA Partnership Platform mengenai data yang dikumpulkan, tujuan pemrosesan, akses, penyimpanan, dan hak pengguna.',
};

export default function KebijakanPrivasiPage() {
  return <LegalArticle content={readLegalDocument('privacy')} />;
}
