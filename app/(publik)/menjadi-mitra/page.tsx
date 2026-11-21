import type { Metadata } from 'next';
import { BecomePartnerLanding } from '@/src/components/public/BecomePartnerLanding';

export const metadata: Metadata = {
  title: 'Menjadi Mitra',
  description: 'Ajukan kemitraan organisasi dengan PSA, lengkapi dokumen pendukung, dan publikasikan program kolaborasi Anda.',
};

export default function MenjadiMitraPage() {
  return <BecomePartnerLanding />;
}
