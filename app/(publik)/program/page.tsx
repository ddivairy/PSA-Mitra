import type { Metadata } from 'next';
import { ProgramCatalogPage } from '@/src/components/public/ProgramCatalogPage';

export const metadata: Metadata = {
  title: 'Program Kolaborasi',
  description: 'Jelajahi katalog program kerelawanan terverifikasi dari mitra resmi PSA di berbagai wilayah Indonesia.',
};

export default function ProgramPage() {
  return <ProgramCatalogPage />;
}
