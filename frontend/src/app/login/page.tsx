'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MsrMonogram } from '@/components/shared/msr-monogram';
import {
  ALL_ROLE_DEFINITIONS,
  DEMO_ACCOUNTS,
  FUTURE_DEMO_ROLES,
  getDefaultRouteForRole,
} from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';
import { cn } from '@/lib/utils';

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, 'Enter your work Email or Employee ID (e.g., founder@msraroma.in or MSR-EMP-104).'),
  password: z
    .string()
    .min(4, 'Enter a 4+ character demo password (e.g., demo1234).'),
  rememberMe: z.boolean().default(true),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function SpiceBotanicalMotif() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 220"
      className="pointer-events-none select-none w-full max-w-[300px] opacity-25"
      fill="none"
    >
      <circle cx="160" cy="110" r="88" stroke="#D4A853" strokeWidth="0.9" strokeDasharray="4 4" />
      <circle cx="160" cy="110" r="56" stroke="#10B981" strokeWidth="0.9" />
      {/* Subtle stylized star-anise & spice leaf geometry */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 160 110)`}>
          <path
            d="M160 110 C166 86, 168 68, 160 54 C152 68, 154 86, 160 110 Z"
            stroke="#D4A853"
            strokeWidth="1"
            fill="rgba(212, 168, 83, 0.08)"
          />
          <circle cx="160" cy="48" r="2" fill="#D4A853" />
        </g>
      ))}
      <circle cx="160" cy="110" r="8" fill="#065F46" stroke="#D4A853" strokeWidth="1.2" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const isAuthenticated = useErpStore((s) => s.isAuthenticated);
  const currentUser = useErpStore((s) => s.currentUser);
  const theme = useErpStore((s) => s.theme);
  const toggleTheme = useErpStore((s) => s.toggleTheme);
  const loginWithCredentials = useErpStore((s) => s.loginWithCredentials);
  const loginAsDemoAccount = useErpStore((s) => s.loginAsDemoAccount);
  const pushToast = useErpStore((s) => s.pushToast);

  const [showPassword, setShowPassword] = React.useState(false);
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = React.useState(false);
  const [showFutureRoles, setShowFutureRoles] = React.useState(false);
  const [loadingAccountId, setLoadingAccountId] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: 'founder@msraroma.in',
      password: '',
      rememberMe: true,
    },
  });

  React.useEffect(() => {
    if (isAuthenticated && currentUser) {
      router.replace(getDefaultRouteForRole(currentUser.role));
    }
  }, [currentUser, isAuthenticated, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    await new Promise((r) => setTimeout(r, 380));
    const result = loginWithCredentials(
      values.identifier,
      values.password,
      values.rememberMe
    );
    if (!result.ok) {
      setAuthError(result.error);
      return;
    }
    pushToast('Signed In (Demo Mode)', 'Active session initialized from mock directory.', 'success');
    router.push(result.redirectTo);
  };

  const handleQuickDemoLogin = async (accountId: string) => {
    setAuthError(null);
    setLoadingAccountId(accountId);
    await new Promise((r) => setTimeout(r, 260));
    const nextRoute = loginAsDemoAccount(accountId, true);
    const chosen = [...DEMO_ACCOUNTS, ...FUTURE_DEMO_ROLES].find((a) => a.id === accountId);
    pushToast(
      `Demo Session · ${chosen?.roleLabel ?? 'User'}`,
      `Signed in as ${chosen?.name ?? ''} (${chosen?.employeeId ?? ''}).`,
      'success'
    );
    setLoadingAccountId(null);
    router.push(nextRoute);
  };

  const handlePrefillAccount = (identifier: string) => {
    setAuthError(null);
    setValue('identifier', identifier, { shouldValidate: true });
    setValue('password', 'demo1234', { shouldValidate: true });
  };

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-12 bg-background text-foreground">
      {/* LEFT BRANDED PANEL */}
      <aside className="relative flex flex-col justify-between bg-[#071F1B] text-white px-6 py-6 sm:px-10 lg:col-span-5 lg:px-12 lg:py-10 overflow-hidden border-b border-emerald-950 lg:border-b-0 lg:border-r lg:border-[#123831]">
        {/* Top Brand Identity */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <MsrMonogram className="h-11 w-11 shrink-0" />
            <div>
              <p className="font-heading text-base font-bold tracking-wider text-white">
                MSR AROMA PRIVATE LIMITED
              </p>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#D4A853]">
                PURITY IS OUR PROMISE
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            className="lg:hidden h-8 w-8 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </Button>
        </div>

        {/* Desktop Visual & Value Proposition (simplified on mobile) */}
        <div className="relative z-10 my-6 lg:my-0 space-y-6">
          <div className="hidden lg:flex justify-start">
            <SpiceBotanicalMotif />
          </div>

          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded border border-[#D4A853]/35 bg-[#065F46]/40 px-2.5 py-1 text-[11px] font-medium text-[#D4A853]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Indian Spices & FMCG Enterprise ERP
            </div>

            <h1 className="font-heading text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-white leading-snug">
              Unified Sales, GST Billing, Batch Inventory & Field Execution
            </h1>

            <p className="hidden sm:block text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-md">
              Built for MSR Aroma&apos;s manufacturing plant and multi-tier distribution network
              — from whole-spice procurement and batch grinding to Super Stockists, Distributors,
              and field sales collections.
            </p>
          </div>

          <div className="hidden lg:grid grid-cols-2 gap-3 pt-2 text-xs">
            <div className="rounded-md border border-[#123831] bg-[#0D2E28]/60 p-3">
              <p className="font-semibold text-white">Maker-Checker Controls</p>
              <p className="mt-0.5 text-[11px] text-slate-300/80">
                Pending bills & collections stay isolated from official ledger balances.
              </p>
            </div>
            <div className="rounded-md border border-[#123831] bg-[#0D2E28]/60 p-3">
              <p className="font-semibold text-white">Role-Scoped Views</p>
              <p className="mt-0.5 text-[11px] text-slate-300/80">
                Executive BI, Operations Admin & Territory Field Sales portals.
              </p>
            </div>
          </div>
        </div>

        {/* Footer Legal / Prototype Notice */}
        <div className="relative z-10 hidden lg:flex items-center justify-between border-t border-[#123831] pt-4 text-[11px] text-slate-400">
          <span>Hyderabad HQ · Telangana, India</span>
          <span className="text-[#D4A853]/90">Client Approval Prototype</span>
        </div>
      </aside>

      {/* RIGHT LOGIN AREA */}
      <main className="relative flex flex-1 flex-col justify-center px-5 py-8 sm:px-10 lg:col-span-7 lg:px-14 xl:px-20">
        {/* Desktop Theme Switcher */}
        <div className="hidden lg:flex items-center justify-end gap-2 absolute right-6 top-6">
          <Badge variant="gold" className="gap-1">
            <Sparkles className="h-3 w-3" />
            Demo Mode Active
          </Badge>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </Button>
        </div>

        <div className="mx-auto w-full max-w-xl space-y-6">
          {/* Mobile Demo Mode Indicator */}
          <div className="flex items-center justify-between lg:hidden">
            <Badge variant="gold" className="gap-1">
              <Sparkles className="h-3 w-3" />
              Demo Mode Active
            </Badge>
            <span className="text-[11px] text-muted-foreground">No real passwords stored</span>
          </div>

          {/* Login Heading */}
          <div className="space-y-1.5">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Welcome back
            </h2>
            <p className="text-sm text-muted-foreground">
              Sign in with your MSR Aroma work email or Employee ID, or choose a demo role below.
            </p>
          </div>

          {/* Login Form Card */}
          <Card className="p-5 sm:p-6 shadow-elevated">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/35 px-3 py-2.5 text-xs text-red-700 dark:text-red-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="identifier">Email or Employee ID</Label>
                <Input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. ramesh.k@msraroma.in or MSR-EMP-104"
                  aria-invalid={!!errors.identifier}
                  {...register('identifier')}
                />
                {errors.identifier && (
                  <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                    {errors.identifier.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter demo password (e.g. demo1234)"
                    className="pr-10"
                    aria-invalid={!!errors.password}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-xs text-muted-foreground">Sign in again after refreshing</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Lock className="h-3 w-3" />
                  Demo only
                </span>
              </div>

              <Button type="submit" className="w-full h-10" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </Card>

          {/* Separate Demo Account Selector for Client Presentations */}
          <Card className="p-4 sm:p-5 border-dashed bg-secondary/25 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-primary" />
                  Demo Account Selector (Client Presentation)
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Launch directly into any active prototype dashboard or pre-fill the login form.
                </p>
              </div>
              <Badge variant="outline" className="text-[10px]">
                {ALL_ROLE_DEFINITIONS.length} Roles Architected
              </Badge>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {DEMO_ACCOUNTS.filter((acc) => acc.role !== 'SALES_EMPLOYEE').map((acc) => {
                const isBusy = loadingAccountId === acc.id;
                return (
                  <div
                    key={acc.id}
                    className="flex flex-col justify-between rounded-md border bg-card p-3 transition-colors hover:border-primary/45"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-white">
                          {acc.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {acc.roleLabel}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {acc.name} · <span className="font-mono">{acc.employeeId}</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-2 text-[11px] text-muted-foreground leading-snug">
                      {acc.territory}
                    </p>

                    <div className="mt-3 flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 flex-1 text-[11px]"
                        disabled={!!loadingAccountId}
                        onClick={() => handleQuickDemoLogin(acc.id)}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <>
                            Sign in
                            <ArrowRight className="h-3 w-3" />
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        onClick={() => handlePrefillAccount(acc.email)}
                      >
                        Fill
                      </Button>
                    </div>
                  </div>
                );
              })}
              <div className="flex flex-col justify-between rounded-md border bg-card p-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-white">E</span>
                  <div>
                    <p className="text-xs font-semibold text-foreground">Employee portal</p>
                    <p className="text-[11px] text-muted-foreground">One portal for all employees</p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">Enter your own email or employee ID and password above.</p>
                <Button type="button" size="sm" className="mt-3 h-7 text-[11px]" onClick={() => {
                  setValue('identifier', '');
                  document.getElementById('identifier')?.focus();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}>
                  Sign in as employee <ArrowRight className="h-3 w-3" />
                </Button>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowFutureRoles((v) => !v)}
                className="text-[11px] font-medium text-primary hover:underline"
              >
                {showFutureRoles
                  ? 'Hide prepared future roles (10 additional roles)'
                  : 'View prepared future role identifiers (GM, Sales Manager, Accountant, Stock, Production, CA, Channel Partners)'}
              </button>

              {showFutureRoles && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {FUTURE_DEMO_ROLES.map((fr) => (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => handleQuickDemoLogin(fr.id)}
                      className="inline-flex items-center gap-1 rounded border bg-card px-2 py-1 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
                    >
                      <CheckCircle2 className="h-3 w-3 text-primary/70" />
                      <span>{fr.roleLabel}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Card>

          <p className="text-center text-[11px] text-muted-foreground">
            Prototype Note: Frontend authentication & route visibility are demonstration-only. Production authentication, JWT/MFA, and PostgreSQL RLS will run in NestJS.
          </p>
        </div>
      </main>

      {/* Forgot Password Prototype Info Dialog */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Password Recovery (Prototype Notice)</DialogTitle>
            <DialogDescription>
              Real password resets and OTP/MFA verification will be handled by the NestJS authentication service in production.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs text-muted-foreground">
            <p className="rounded-md border bg-secondary/40 p-3 text-foreground">
              For this client demonstration, use any <strong>4+ character passphrase</strong> (such as{' '}
              <code className="font-mono font-semibold">demo1234</code>) with a valid Demo Email or Employee ID, or click{' '}
              <strong>Sign in</strong> on any Demo Account card.
            </p>
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setForgotOpen(false)}>
                Got it
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
