import type { ReactNode } from 'react';
import { AuthUIProvider } from '@/src/components/layout/AuthUIProvider';

export default function PortalRouteLayout({ children }: { children: ReactNode }) {
  return <AuthUIProvider>{children}</AuthUIProvider>;
}
