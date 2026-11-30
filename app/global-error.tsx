'use client';

import '@/styles/globals.css';

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id">
      <head>
        <title>Terjadi Kesalahan | PSA Partnership Platform</title>
      </head>
      <body style={{ backgroundColor: 'var(--public-paper, var(--bg))', fontFamily: 'var(--font-sans)' }}>
        <main className="flex min-h-dvh items-center justify-center px-4 py-12">
          <section
            className="w-full max-w-xl rounded-2xl border p-7 sm:p-10"
            style={{ backgroundColor: 'var(--public-surface, var(--surface))', borderColor: 'var(--public-line, var(--line))' }}
          >
            <p className="text-sm font-bold" style={{ color: 'var(--public-blue, var(--steel))' }}>Gagal memuat</p>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl" style={{ color: 'var(--public-navy, var(--navy))' }}>
              Aplikasi belum dapat ditampilkan
            </h1>
            <p className="mt-4 text-base leading-7" style={{ color: 'var(--public-muted, var(--muted))' }}>
              Coba muat ulang halaman. Jika masalah berlanjut, periksa koneksi dan buka kembali alamat ini.
            </p>
            <button
              type="button"
              onClick={retry}
              className="mt-7 inline-flex min-h-11 items-center rounded-lg px-5 py-2 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ backgroundColor: 'var(--public-navy, var(--navy))', outlineColor: 'var(--public-focus, #1d65ad)' }}
            >
              Coba lagi
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
