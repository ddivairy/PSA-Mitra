import Link from 'next/link';
import { Building2, ExternalLink, Handshake, ShieldCheck } from 'lucide-react';
import type { ModuleDefinition } from '@/src/modules/registry';
import { Card, EmptyState, SectionHeader } from '@/src/components/ui';

const iconMap: Record<string, typeof Handshake> = { handshake: Handshake, shield: ShieldCheck, building: Building2, external: ExternalLink };

function ModuleIcon({ name }: { name: string }) {
  const Icon = iconMap[name] || ExternalLink;
  return <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />;
}

export function HubGrid({ modules }: { modules: ModuleDefinition[] }) {
  return (
    <main className="min-h-dvh bg-[var(--public-surface-alt)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-8">
        <SectionHeader
          eyebrow="Hub Internal"
          title="Ruang Kerja PSA"
          description="Pilih modul sesuai peran Anda. Modul eksternal dibuka di tab baru dan tidak berbagi sesi dengan aplikasi ini."
        />

        {modules.length === 0 ? (
          <EmptyState title="Belum ada modul" description="Akun ini belum memiliki modul aktif. Hubungi admin PSA jika Anda memerlukan akses." />
        ) : (
          <nav aria-label="Modul yang dapat diakses" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {modules.map(module => {
              const isExternal = module.type === 'external';
              const active = module.aktif && (!isExternal || Boolean(module.url));
              const body = (
                <>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--public-blue-soft)] text-[var(--public-blue-strong)]">
                    <ModuleIcon name={module.ikon} />
                  </span>
                  <div className="space-y-1">
                    <p className="text-lg font-bold text-[var(--public-navy)]">{module.nama}</p>
                    <p className="text-sm text-[var(--public-muted)]">{isExternal ? 'Aplikasi terpisah · buka di tab baru' : module.area === 'publik' ? 'Modul publik' : 'Modul internal'}</p>
                  </div>
                  <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-[var(--public-blue-strong)]">
                    {isExternal ? <>Buka Presensi <ExternalLink size={14} aria-hidden="true" /></> : 'Buka modul'}
                  </span>
                  {isExternal && <p className="text-[11px] text-[var(--public-muted)]">Tidak ada SSO: login dapat diminta oleh aplikasi Presensi Magang.</p>}
                </>
              );

              if (!active) {
                return <Card key={module.id} className="opacity-70"><div className="flex min-h-[180px] flex-col gap-4">{body}<span className="text-xs font-semibold text-amber-700">Belum aktif / URL belum dikonfigurasi</span></div></Card>;
              }

              if (isExternal) {
                return (
                  <a key={module.id} href={module.url} target="_blank" rel="noopener noreferrer" aria-label={`${module.nama}, buka aplikasi eksternal di tab baru`} className="block rounded-[var(--public-radius-xl)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]">
                    <Card interactive className="h-full"><div className="flex min-h-[180px] flex-col gap-4">{body}</div></Card>
                  </a>
                );
              }

              return (
                <Link key={module.id} href={module.route || '/'} className="block rounded-[var(--public-radius-xl)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]">
                  <Card interactive className="h-full"><div className="flex min-h-[180px] flex-col gap-4">{body}</div></Card>
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </main>
  );
}
