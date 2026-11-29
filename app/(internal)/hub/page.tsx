import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/require-role';
import { getAccessibleModules } from '@/src/modules/registry';
import type { UserRole } from '@/src/types';
import { HubGrid } from '@/src/components/hub/HubGrid';

export const runtime = 'nodejs';

const HUB_ROLES: UserRole[] = ['volunteer', 'partner', 'admin', 'staf_internal', 'magang', 'super_admin'];

export default async function HubPage() {
  const auth = await requireRole(HUB_ROLES);
  if ('error' in auth) {
    if (auth.status === 401) redirect('/');
    if (auth.status === 403) redirect('/403');
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-lg border border-slate-300 bg-white p-6">
          <h1 className="text-2xl font-bold text-slate-900">Hub belum tersedia</h1>
          <p className="mt-3 text-slate-700">Konfigurasi server belum lengkap. Coba muat ulang halaman ini setelah lingkungan siap.</p>
        </div>
      </main>
    );
  }

  const modules = getAccessibleModules(auth.role as UserRole)
    .filter(module => module.type === 'internal' || Boolean(module.url));

  return <HubGrid modules={modules} />;
}
