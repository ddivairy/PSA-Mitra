import type { Metadata } from 'next';
import { PartnerRegistrationPage } from '@/src/components/public/PublicRegistrationPages';

export const metadata: Metadata = {
  title: 'Pengajuan Kemitraan',
  description: 'Ajukan profil organisasi dan dokumen pendukung untuk menjadi mitra resmi PSA.',
};

export default function PengajuanMitraPage() {
  return <PartnerRegistrationPage />;
}
