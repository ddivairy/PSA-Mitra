import Link from 'next/link';

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Halaman ini tidak dapat diakses</h1>
        <p className="mt-3 text-base leading-7 text-slate-700">
          Akun Anda tidak memiliki hak untuk membuka halaman ini. Kembali ke beranda atau buka hub untuk melihat modul yang tersedia.
        </p>
        <nav aria-label="Navigasi setelah akses ditolak" className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
            Ke beranda
          </Link>
          <Link href="/hub" className="inline-flex min-h-11 items-center rounded-md border border-slate-500 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
            Ke hub
          </Link>
        </nav>
      </div>
    </main>
  );
}
