import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicProgram } from '@/src/lib/public-program';
import { PublicProgramDetail } from '@/src/components/public/PublicProgramDetail';

export const dynamic = 'force-dynamic';

type ProgramDetailProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: ProgramDetailProps): Promise<Metadata> {
  const { id } = await params;
  const result = await getPublicProgram(id);
  if (result.status !== 'ready') {
    return {
      title: 'Program Tidak Tersedia',
      description: 'Detail program kemitraan PSA belum dapat ditampilkan.',
    };
  }
  return {
    title: result.program.title,
    description: result.program.summary,
  };
}

export default async function ProgramDetailPage({ params }: ProgramDetailProps) {
  const { id } = await params;
  const result = await getPublicProgram(id);
  if (result.status === 'unavailable') return <Unavailable />;
  if (result.status === 'missing') notFound();
  return <PublicProgramDetail program={result.program} />;
}

function Unavailable() {
  return <div className="mx-auto max-w-3xl px-5 py-24 text-center"><h1 className="text-2xl font-bold text-slate-900">Detail program belum tersedia</h1><p className="mt-3 text-slate-600">Katalog belum dapat dimuat. Silakan coba lagi atau kembali ke daftar program.</p><Link href="/program" className="mt-6 inline-flex rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white">Kembali ke katalog program</Link></div>;
}
