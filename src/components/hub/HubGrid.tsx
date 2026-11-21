import Link from 'next/link';
import { Building2, ExternalLink, Handshake, ShieldCheck } from 'lucide-react';
import type { ModuleDefinition } from '@/src/modules/registry';

const iconMap: Record<string, typeof Handshake> = {
  handshake: Handshake,
  shield: ShieldCheck,
  building: Building2,
  external: ExternalLink,
};

function ModuleIcon({ name }: { name: string }) {
  const Icon = iconMap[name] || ExternalLink;
  return <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />;
}

export function HubGrid({ modules }: { modules: ModuleDefinition[] }) {
  return (
    <main className="min-h-dvh bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Ruang kerja</h1>
        <p className="mt-2 max-w-2xl text-base leading-7 text-slate-700">Pilih modul yang tersedia untuk akun Anda.</p>
        {modules.length === 0 ? (
          <p className="mt-8 rounded-lg border border-slate-300 bg-white p-6 text-slate-700">Belum ada modul yang dapat dibuka oleh akun ini.</p>
        ) : (
          <nav aria-label="Modul yang dapat diakses" className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {modules.map(module => {
              const isExternal = module.type === 'external';
              const active = module.aktif && (!isExternal || Boolean(module.url));
              const content = (
                <>
                  <span className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-100 text-blue-700">
                    <ModuleIcon name={module.ikon} />
                  </span>
                  <span className="mt-4 block text-lg font-semibold text-slate-900">{module.nama}</span>
                  <span className="mt-1 block text-sm text-slate-700">{module.area === 'publik' ? 'Area publik' : 'Area internal'}</span>
                  <span className="mt-3 block text-sm text-slate-700">
                    {isExternal ? 'Aplikasi eksternal, dibuka di tab baru' : 'Buka modul'}
                  </span>
                  {!active && <span className="mt-2 block text-sm font-semibold text-slate-800">Belum aktif</span>}
                </>
              );
              const className = 'block min-h-11 rounded-lg border border-slate-500 bg-white p-5 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700';

              if (!active) {
                return <div key={module.id} aria-disabled="true" className="rounded-lg border border-slate-300 bg-white p-5 opacity-70">{content}</div>;
              }
              if (isExternal) {
                return (
                  <a key={module.id} href={module.url} target="_blank" rel="noopener noreferrer" className={className} aria-label={`${module.nama}, buka aplikasi eksternal di tab baru`}>
                    {content}
                  </a>
                );
              }
              return <Link key={module.id} href={module.route || '/'} className={className}>{content}</Link>;
            })}
          </nav>
        )}
      </div>
    </main>
  );
}
