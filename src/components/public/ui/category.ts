import type { LucideIcon } from 'lucide-react';
import { GraduationCap, Leaf, HeartPulse, Users, Cpu } from 'lucide-react';
import type { ProgramCategory } from '@/src/types';

export const CATEGORY_STYLES: Record<ProgramCategory, { label: string; chip: string; accent: string; soft: string; Icon: LucideIcon }> = {
  Pendidikan: {
    label: 'Pendidikan',
    chip: 'bg-sky-100 text-sky-800 border-sky-200',
    accent: 'text-sky-700',
    soft: 'bg-sky-50',
    Icon: GraduationCap,
  },
  Lingkungan: {
    label: 'Lingkungan',
    chip: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    accent: 'text-emerald-700',
    soft: 'bg-emerald-50',
    Icon: Leaf,
  },
  Kesehatan: {
    label: 'Kesehatan',
    chip: 'bg-rose-100 text-rose-800 border-rose-200',
    accent: 'text-rose-700',
    soft: 'bg-rose-50',
    Icon: HeartPulse,
  },
  'Pemberdayaan Masyarakat': {
    label: 'Pemberdayaan Masyarakat',
    chip: 'bg-amber-100 text-amber-900 border-amber-200',
    accent: 'text-amber-700',
    soft: 'bg-amber-50',
    Icon: Users,
  },
  'Teknologi & Digital': {
    label: 'Teknologi & Digital',
    chip: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    accent: 'text-indigo-700',
    soft: 'bg-indigo-50',
    Icon: Cpu,
  },
};

export function getCategoryStyle(category: string) {
  return CATEGORY_STYLES[category as ProgramCategory] ?? {
    label: category,
    chip: 'bg-slate-100 text-slate-800 border-slate-200',
    accent: 'text-public-blue',
    soft: 'bg-slate-50',
    Icon: Users,
  };
}
