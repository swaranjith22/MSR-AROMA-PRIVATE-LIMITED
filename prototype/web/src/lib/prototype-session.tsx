'use client';

import * as React from 'react';
import { DEMO_PERSONAS, DemoPersona, DemoRoleKey } from '@/data/mock-erp-data';

interface PrototypeSessionContextValue {
  persona: DemoPersona;
  setRole: (role: DemoRoleKey) => void;
  isSignedIn: boolean;
  signInAs: (role: DemoRoleKey) => void;
  signOut: () => void;
}

const PrototypeSessionContext = React.createContext<PrototypeSessionContextValue | null>(null);

export function PrototypeSessionProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = React.useState<DemoRoleKey>('founder');
  const [isSignedIn, setIsSignedIn] = React.useState<boolean>(true);

  const persona = React.useMemo(
    () => DEMO_PERSONAS.find((p) => p.role === role) ?? DEMO_PERSONAS[0],
    [role]
  );

  const setRole = React.useCallback((nextRole: DemoRoleKey) => {
    setRoleState(nextRole);
  }, []);

  const signInAs = React.useCallback((nextRole: DemoRoleKey) => {
    setRoleState(nextRole);
    setIsSignedIn(true);
  }, []);

  const signOut = React.useCallback(() => {
    setIsSignedIn(false);
  }, []);

  return (
    <PrototypeSessionContext.Provider value={{ persona, setRole, isSignedIn, signInAs, signOut }}>
      {children}
    </PrototypeSessionContext.Provider>
  );
}

export function usePrototypeSession() {
  const ctx = React.useContext(PrototypeSessionContext);
  if (!ctx) {
    return {
      persona: DEMO_PERSONAS[0],
      setRole: () => {},
      isSignedIn: true,
      signInAs: () => {},
      signOut: () => {},
    };
  }
  return ctx;
}
