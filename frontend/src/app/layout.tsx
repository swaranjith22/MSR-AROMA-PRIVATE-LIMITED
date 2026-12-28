import type { Metadata } from 'next';
import './globals.css';
import { AppShell } from '@/components/layout/app-shell';

export const metadata: Metadata = {
  title: 'MSR Aroma Private Limited · Enterprise ERP',
  description:
    'Enterprise ERP platform for MSR Aroma Private Limited — Spices & FMCG manufacturing and distribution.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.classList.toggle('dark',localStorage.getItem('msr_erp_theme')==='dark')}catch(e){}" }} />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
