import type { Metadata } from 'next';
import { PublicLanding } from '@/src/components/public/PublicLanding';

export const metadata: Metadata = {
  title: 'Beranda',
  description: 'Platform resmi kemitraan dan relawan PSA. Jelajahi program kolaborasi, direktori mitra terverifikasi, dan alur pendaftaran relawan.',
};

export default function HomePage() {
  return <PublicLanding />;
}
