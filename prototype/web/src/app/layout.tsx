import type { Metadata } from 'next';
import './globals.css';
import { PrototypeSessionProvider } from '@/lib/prototype-session';
import { PrototypeToastProvider } from '@/components/erp/prototype-toast';
import { ErpModuleStoreProvider } from '@/components/erp/module-engine/store';
import { AppShell } from '@/components/layout/app-shell';

export const metadata: Metadata = {
  title: 'MSR Aroma Private Limited · ERP Client Approval Prototype',
  description:
    'Clickable UI/UX approval prototype for MSR Aroma Private Limited enterprise spices & FMCG ERP.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <PrototypeSessionProvider>
          <PrototypeToastProvider>
            <ErpModuleStoreProvider>
              <AppShell>{children}</AppShell>
            </ErpModuleStoreProvider>
          </PrototypeToastProvider>
        </PrototypeSessionProvider>
      </body>
    </html>
  );
}
