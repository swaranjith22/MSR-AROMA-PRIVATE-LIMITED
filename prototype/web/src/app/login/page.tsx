'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  FlaskConical,
  KeyRound,
  Lock,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { DEMO_PERSONAS, DemoRoleKey } from '@/data/mock-erp-data';
import { usePrototypeSession } from '@/lib/prototype-session';
import { usePrototypeToast } from '@/components/erp/prototype-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FormField } from '@/components/erp/form-field';
import { cn } from '@/lib/utils';

export default function LoginPage() {
  const router = useRouter();
  const { signInAs } = usePrototypeSession();
  const { notify } = usePrototypeToast();

  const [selectedRole, setSelectedRole] = React.useState<DemoRoleKey>('founder');
  const [identifier, setIdentifier] = React.useState('arjun.singh@msraroma-demo.in');
  const [password, setPassword] = React.useState('DemoPass#2026');
  const [step, setStep] = React.useState<'credentials' | 'mfa'>('credentials');
  const [otp, setOtp] = React.useState('482910');
  const [formError, setFormError] = React.useState('');

  const activePersona = DEMO_PERSONAS.find((p) => p.role === selectedRole) ?? DEMO_PERSONAS[0];

  const handleSelectPersona = (role: DemoRoleKey) => {
    const p = DEMO_PERSONAS.find((item) => item.role === role);
    if (!p) return;
    setSelectedRole(role);
    setIdentifier(p.email);
    setStep('credentials');
    setFormError('');
  };

  const handleCredentialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setFormError('Please enter both demo email/mobile and password.');
      return;
    }
    setFormError('');
    if (activePersona.mfaRequired) {
      setStep('mfa');
      notify('MFA Challenge Simulated', 'Privileged role requires TOTP verification.', 'info');
      return;
    }
    signInAs(selectedRole);
    notify('Signed in (Prototype Simulation)', `Entered as ${activePersona.title}`, 'success');
    router.push(activePersona.landingRoute);
  };

  const handleMfaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length < 6) {
      setFormError('Enter any 6-digit simulated OTP code (e.g. 482910).');
      return;
    }
    signInAs(selectedRole);
    notify('MFA Verified (Simulation)', `Signed in as ${activePersona.title}`, 'success');
    router.push(activePersona.landingRoute);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-forest-950 via-forest-900 to-slate-900 flex flex-col justify-between p-4 lg:p-8">
      {/* Top Prototype Notice */}
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs text-white backdrop-blur">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-spice-500" />
          <span>
            <strong>MSR AROMA PRIVATE LIMITED</strong> · UI/UX Client Approval Prototype (No Live
            Authentication or Backend)
          </span>
        </div>
        <Badge variant="spice">All Figures & Identities Are Illustrative</Badge>
      </div>

      {/* Main Split Card */}
      <div className="mx-auto my-8 grid w-full max-w-6xl gap-6 lg:grid-cols-12 items-stretch">
        {/* Left Brand & Architecture Summary */}
        <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-6 lg:p-8 text-white backdrop-blur">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-spice-500 text-lg font-bold text-white shadow">
                M
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">MSR Aroma ERP</h1>
                <p className="text-xs text-forest-100/80">
                  Spices & FMCG Manufacturing · Multi-Tier Distribution · Indian GST
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl lg:text-3xl font-bold leading-tight">
                One governed system from raw spice procurement to GST filing.
              </h2>
              <p className="text-sm text-forest-100/85 leading-relaxed">
                Select any enterprise persona on the right to preview role-scoped dashboards,
                territory controls, immutable financial workflows, the restricted CA portal, and the
                Flutter Android companion.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                <ShieldCheck className="h-4 w-4 text-spice-500" />
                <p className="mt-2 text-xs font-semibold">RBAC + Territory/Party Scopes</p>
                <p className="mt-0.5 text-[11px] text-forest-100/75">
                  Privileged roles (Founder, Admin, CA) enforce MFA verification.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                <Smartphone className="h-4 w-4 text-spice-500" />
                <p className="mt-2 text-xs font-semibold">Shared Web & Android Core</p>
                <p className="mt-0.5 text-[11px] text-forest-100/75">
                  All GST, pricing, credit & stock rules remain backend-authoritative.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-white/10 pt-4 text-[11px] text-forest-100/75 flex flex-wrap justify-between gap-2">
            <span>Pre-Approval Prototype · Next.js + Tailwind + shadcn/ui</span>
            <span>Currency: INR (₹) · Dates: DD/MM/YYYY</span>
          </div>
        </div>

        {/* Right Login + Role Persona Picker */}
        <Card className="lg:col-span-6 border-0 shadow-2xl">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl">Sign in to Prototype</CardTitle>
                <CardDescription>
                  Choose a demonstration persona or enter simulated credentials below.
                </CardDescription>
              </div>
              <Badge variant="outline" className="font-mono text-[10px]">
                DEMO AUTH
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Quick Persona Selector */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                1. Preview Role Persona
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEMO_PERSONAS.map((p) => {
                  const selected = p.role === selectedRole;
                  return (
                    <button
                      key={p.role}
                      type="button"
                      onClick={() => handleSelectPersona(p.role)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all',
                        selected
                          ? 'border-primary bg-forest-50/70 ring-1 ring-primary'
                          : 'bg-white hover:bg-slate-50'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold',
                          selected ? 'bg-primary text-white' : 'bg-slate-100 text-slate-700'
                        )}
                      >
                        {p.initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <p className="truncate text-xs font-semibold text-foreground">{p.title}</p>
                          {p.mfaRequired && (
                            <span className="rounded bg-spice-100 px-1 text-[9px] font-semibold text-spice-700">
                              MFA
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[10px] text-muted-foreground">{p.scopeLabel}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Credentials / MFA Form */}
            {step === 'credentials' ? (
              <form onSubmit={handleCredentialSubmit} className="space-y-3.5 border-t pt-4">
                <FormField id="login-id" label="Email or Registered Mobile" required>
                  <Input
                    id="login-id"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="name@msraroma-demo.in"
                  />
                </FormField>

                <FormField
                  id="login-pass"
                  label="Password"
                  required
                  hint="Simulated credential check — no real password verification occurs."
                >
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="login-pass"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </FormField>

                {formError && (
                  <p className="text-xs font-medium text-destructive" role="alert">
                    {formError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Button type="submit" className="w-full sm:w-auto">
                    {activePersona.mfaRequired ? 'Continue to MFA Step' : 'Enter ERP Prototype'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      signInAs(selectedRole);
                      router.push('/dashboard');
                    }}
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Quick Enter Command Centre
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleMfaSubmit} className="space-y-3.5 border-t pt-4">
                <div className="rounded-xl border border-forest-100 bg-forest-50/70 p-3 text-xs text-forest-900">
                  <p className="font-semibold flex items-center gap-1.5">
                    <KeyRound className="h-4 w-4 text-primary" />
                    Mandatory MFA Verification ({activePersona.title})
                  </p>
                  <p className="mt-1 text-[11px] text-forest-800">
                    Per security architecture, Super Admin, Admin, and Chartered Accountant logins
                    require a 6-digit authenticator OTP.
                  </p>
                </div>

                <FormField id="login-otp" label="6-Digit Authenticator OTP (Simulated)" required>
                  <Input
                    id="login-otp"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    maxLength={6}
                    className="font-mono tracking-widest text-center text-base"
                  />
                </FormField>

                {formError && (
                  <p className="text-xs font-medium text-destructive" role="alert">
                    {formError}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button type="submit">
                    Verify MFA & Open Workspace
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setStep('credentials')}>
                    Back
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      <p className="mx-auto text-center text-[11px] text-forest-100/60">
        MSR Aroma Private Limited · Client Pre-Approval Prototype · Sample Date: 24/12/2026
      </p>
    </div>
  );
}
