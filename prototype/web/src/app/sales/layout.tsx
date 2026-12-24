'use client';

import * as React from 'react';
import { SalesModuleProvider } from './sales-store';

export default function SalesLayout({ children }: { children: React.ReactNode }) {
  return <SalesModuleProvider>{children}</SalesModuleProvider>;
}
