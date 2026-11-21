import type { Metadata } from 'next';
import { VolunteerRegistrationPage } from '@/src/components/public/PublicRegistrationPages';

export const metadata: Metadata = {
  title: 'Pendaftaran Relawan',
  description: 'Kirim pendaftaran relawan PSA untuk mengikuti program kolaborasi yang ditinjau dan dipantau oleh admin PSA.',
};

export default function DaftarRelawanPage() {
  return <VolunteerRegistrationPage />;
}
