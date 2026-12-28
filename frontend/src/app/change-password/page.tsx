'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, KeyRound } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, apiClient } from '@/services/api-client';
import { useErpStore } from '@/store/use-erp-store';

export default function ChangePasswordPage() {
  const router = useRouter();
  const logout = useErpStore((state) => state.logout);
  const mustChangePassword = useErpStore((state) => state.currentUser?.mustChangePassword);
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmation, setConfirmation] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [policy, setPolicy] = React.useState<{ minLength: number; requireComplexity: boolean } | null>(null);

  React.useEffect(() => {
    let mounted = true;
    apiClient.passwordPolicy().then((value) => { if (mounted) setPolicy(value); }).catch(() => {
      if (mounted) { setPolicy({ minLength: 12, requireComplexity: true }); setError('Could not load password policy. The standard policy applies.'); }
    });
    return () => { mounted = false; };
  }, []);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (newPassword !== confirmation) {
      setError('The new passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await apiClient.changePassword(currentPassword, newPassword);
      await logout();
      router.replace('/login');
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not change the password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div>
        <Badge variant="outline">ACCOUNT SECURITY</Badge>
        <h1 className="mt-2 text-2xl font-bold">Change your password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mustChangePassword
            ? 'Set a new password before continuing to the ERP.'
            : 'Update your account password. You will need to sign in again.'}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4 text-primary" />
            Password update
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            {error && (
              <div role="alert" className="flex gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="current-password">Current password</Label>
              <Input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" type="password" autoComplete="new-password" minLength={policy?.minLength ?? 12} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
              <p className="text-xs text-muted-foreground">{policy ? `Use at least ${policy.minLength} characters.${policy.requireComplexity ? ' Include uppercase, lowercase, a number and a symbol.' : ''}` : 'Loading password requirements...'}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input id="confirm-password" type="password" autoComplete="new-password" minLength={policy?.minLength ?? 12} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required />
            </div>
            <Button type="submit" disabled={busy || !policy}>{busy ? 'Updating...' : 'Update password'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
