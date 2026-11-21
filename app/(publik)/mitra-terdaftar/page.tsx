import type { Metadata } from 'next';
import { PartnersDirectory } from '@/src/components/public/PartnersDirectory';

export const metadata: Metadata = {
  title: 'Mitra Terdaftar',
  description: 'Direktori organisasi mitra PSA yang telah terverifikasi dan berkolaborasi dalam program dampak sosial.',
};

export default function MitraTerdaftarPage() {
  return <PartnersDirectory />;
}
