import type { ReactNode } from 'react';
import { AuthUIProvider } from '@/src/components/layout/AuthUIProvider';
import { PublicNavbar } from '@/src/components/layout/PublicNavbar';
import { Footer } from '@/src/components/common/Footer';
import { ToastProvider } from '@/src/components/ui/Toast';

export default function PublikLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthUIProvider>
        <div className="public-site min-h-screen flex flex-col bg-[#F8FAFC]">
          <PublicNavbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </AuthUIProvider>
    </ToastProvider>
  );
}
