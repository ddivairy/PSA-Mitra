import type { Metadata } from 'next';
import { AboutPage } from '@/src/components/public/AboutPage';

export const metadata: Metadata = {
  title: 'Tentang PSA',
  description: 'Kenali prinsip, tata kelola, dan komitmen PSA dalam menjembatani relawan, organisasi mitra, serta program kolaborasi berdampak.',
};

export default function TentangPage() {
  return <AboutPage />;
}
