import type { UserRole } from '@/src/types';

export type ModuleArea = 'publik' | 'internal';
export type ModuleType = 'internal' | 'external';

export interface ModuleDefinition {
  id: string;
  nama: string;
  area: ModuleArea;
  type: ModuleType;
  ikon: string;
  roles: UserRole[];
  aktif: boolean;
  route?: string;
  url?: string;
}

export const MODULES: ModuleDefinition[] = [
  {
    id: 'kemitraan',
    nama: 'Kemitraan',
    area: 'publik',
    type: 'internal',
    ikon: 'handshake',
    route: '/',
    roles: ['public', 'volunteer', 'partner', 'admin', 'staf_internal', 'magang'],
    aktif: true,
  },
  {
    id: 'admin',
    nama: 'Admin',
    area: 'internal',
    type: 'internal',
    ikon: 'shield',
    route: '/admin/overview',
    roles: ['admin', 'super_admin'],
    aktif: true,
  },
  {
    id: 'portal-mitra',
    nama: 'Portal Mitra',
    area: 'internal',
    type: 'internal',
    ikon: 'building',
    route: '/mitra/dashboard',
    roles: ['partner'],
    aktif: true,
  },
  {
    id: 'presensi-magang',
    nama: 'Presensi Magang',
    area: 'internal',
    type: 'external',
    ikon: 'external',
    url: process.env.NEXT_PUBLIC_PRESENSI_URL || undefined,
    roles: ['magang', 'staf_internal', 'admin', 'super_admin'],
    aktif: true,
  },
];

export function getAccessibleModules(role: UserRole): ModuleDefinition[] {
  return MODULES.filter(module => module.aktif && module.roles.includes(role));
}
