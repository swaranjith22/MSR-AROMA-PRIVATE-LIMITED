'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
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
  getDefaultRouteForRole,
} from '@/constants/roles';
import { useErpStore } from '@/store/use-erp-store';
import { cn } from '@/lib/utils';
import { ApiError, apiClient } from '@/services/api-client';

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, 'Enter your email or employee ID.'),
  password: z
    .string()
    .min(1, 'Enter your password.'),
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
  const hydrated = useErpStore((s) => s.hydrated);
  const currentUser = useErpStore((s) => s.currentUser);
  const theme = useErpStore((s) => s.theme);
  const toggleTheme = useErpStore((s) => s.toggleTheme);
  const loginWithCredentials = useErpStore((s) => s.loginWithCredentials);
  const pushToast = useErpStore((s) => s.pushToast);

  const [showPassword, setShowPassword] = React.useState(false);
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = React.useState(false);
  const [developmentAccounts, setDevelopmentAccounts] = React.useState<Array<{ role: string; email: string }>>([]);
  const [forgotEmail, setForgotEmail] = React.useState('');
  const [resetToken, setResetToken] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [forgotMessage, setForgotMessage] = React.useState('');
  const [forgotBusy, setForgotBusy] = React.useState(false);

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
      rememberMe: true,
    },
  });

  React.useEffect(() => {
    if (process.env.NODE_ENV !== 'development' || !['localhost', '127.0.0.1'].includes(window.location.hostname)) return;
    let mounted = true;
    apiClient.developmentAccounts().then((accounts) => {
      if (mounted) setDevelopmentAccounts(accounts);
    }).catch(() => { if (mounted) setDevelopmentAccounts([]); });
    return () => { mounted = false; };
  }, []);

  React.useEffect(() => {
    if (isAuthenticated && currentUser) {
      router.replace(currentUser.mustChangePassword ? '/change-password' : getDefaultRouteForRole(currentUser.role));
    }
  }, [currentUser, isAuthenticated, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    const result = await loginWithCredentials(
      values.identifier,
      values.password,
      values.rememberMe
    );
    if (!result.ok) {
      setAuthError(result.error);
      return;
    }
    pushToast('Signed in', 'Authenticated by the MSR AROMA API.', 'success');
    router.replace(result.redirectTo);
  };

  const handleForgotPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setForgotBusy(true);
    setForgotMessage('');
    try {
      const result = await apiClient.forgotPassword(forgotEmail);
      setForgotMessage(result.message);
      if (result.developmentResetToken) setResetToken(result.developmentResetToken);
    } catch (error) {
      setForgotMessage(error instanceof ApiError ? error.message : 'Could not contact the password recovery service.');
    } finally {
      setForgotBusy(false);
    }
  };

  const handlePasswordReset = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setForgotBusy(true);
    try {
      const result = await apiClient.resetPassword(resetToken, newPassword);
      setForgotMessage(result.message);
      setResetToken('');
      setNewPassword('');
    } catch (error) {
      setForgotMessage(error instanceof ApiError ? error.message : 'Could not reset the password.');
    } finally {
      setForgotBusy(false);
    }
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
            <ShieldCheck className="h-3 w-3" />
            Secure sign-in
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
          {/* Mobile security indicator */}
          <div className="flex items-center justify-between lg:hidden">
            <Badge variant="gold" className="gap-1">
              <ShieldCheck className="h-3 w-3" />
              Secure sign-in
            </Badge>
            <span className="text-[11px] text-muted-foreground">Protected session</span>
          </div>

          {/* Login Heading */}
          <div className="space-y-1.5">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Welcome back
            </h2>
            <p className="text-sm text-muted-foreground">
              Sign in with your MSR AROMA email or employee ID.
            </p>
          </div>

          <Card className="p-5 sm:p-6 shadow-elevated">
            {authError && (
              <div role="alert" className="mb-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {developmentAccounts.length > 0 && <div className="space-y-1.5">
                <Label htmlFor="development-account">Development account</Label>
                <select id="development-account" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" defaultValue="" onChange={(event) => { if (event.target.value) setValue('identifier', event.target.value, { shouldValidate: true }); }}>
                  <option value="">Select a development role</option>
                  {developmentAccounts.map((account) => <option key={account.email} value={account.email}>{account.role.replaceAll('_', ' ')} — {account.email}</option>)}
                </select>
                <p className="text-xs text-muted-foreground">Select an account, then enter its password. Passwords are not shown.</p>
              </div>}
              <div className="space-y-1.5">
                <Label htmlFor="identifier">Email / Employee ID</Label>
                <Input id="identifier" type="text" autoComplete="username" placeholder="Email or employee ID" aria-invalid={!!errors.identifier} {...register('identifier')} />
                {errors.identifier && <p className="text-[11px] font-medium text-red-600 dark:text-red-400">{errors.identifier.message}</p>}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button type="button" onClick={() => setForgotOpen(true)} className="text-xs font-medium text-primary hover:underline">Forgot password?</button>
                </div>
                <div className="relative">
                  <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" className="pr-10" aria-invalid={!!errors.password} {...register('password')} />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-[11px] font-medium text-red-600 dark:text-red-400">{errors.password.message}</p>}
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" className="h-4 w-4 rounded border-input accent-primary" {...register('rememberMe')} />
                Keep me signed in on this browser
              </label>
              <Button type="submit" className="w-full h-10" disabled={isSubmitting || !hydrated}>
                {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" />Signing in...</> : !hydrated ? 'Checking session...' : <>Sign in<ArrowRight className="h-4 w-4" /></>}
              </Button>
            </form>
          </Card>

          <p className="text-center text-[11px] text-muted-foreground">
            Authentication and permissions are enforced by the API. Sales, inventory, finance, and other operational records remain prototype data.
          </p>
        </div>
      </main>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Password recovery</DialogTitle>
            <DialogDescription>
              Request a password reset link from the authentication service.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleForgotPassword} className="space-y-3">
            <Label htmlFor="forgot-email">Work email</Label>
            <Input id="forgot-email" type="email" autoComplete="email" required value={forgotEmail} onChange={(event) => setForgotEmail(event.target.value)} />
            <Button size="sm" disabled={forgotBusy}>{forgotBusy ? 'Requesting...' : 'Request reset'}</Button>
            {forgotMessage && <p role="status" className="text-xs text-muted-foreground">{forgotMessage}</p>}
          </form>
          {resetToken && (
            <form onSubmit={handlePasswordReset} className="space-y-3 border-t pt-3">
              <p className="text-xs text-muted-foreground">Development reset token (not shown in production)</p>
              <Input aria-label="Reset token" value={resetToken} onChange={(event) => setResetToken(event.target.value)} required />
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" type="password" autoComplete="new-password" minLength={12} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
              <Button size="sm" disabled={forgotBusy}>{forgotBusy ? 'Resetting...' : 'Set new password'}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
