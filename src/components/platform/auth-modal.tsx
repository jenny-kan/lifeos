'use client';

import { useState, type FormEvent } from 'react';
import { Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/client-api';
import type { User } from '@/lib/types';
import { usePlatformStore } from '@/store/platform-store';
import { PasswordField } from './password-field';

export function AuthModal() {
  const open = usePlatformStore((s) => s.authModalOpen);
  const mode = usePlatformStore((s) => s.authMode);
  const notice = usePlatformStore((s) => s.authNotice);
  const closeAuth = usePlatformStore((s) => s.closeAuth);
  const openAuth = usePlatformStore((s) => s.openAuth);
  const setUser = usePlatformStore((s) => s.setUser);
  const navigate = usePlatformStore((s) => s.navigate);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [confirmDirty, setConfirmDirty] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePasswordChange = (next: string) => {
    setPassword(next);
    // Mirror into the confirm field until the user edits it directly.
    if (!confirmDirty) setConfirm(next);
  };

  const handleGenerated = (generated: string) => {
    setPassword(generated);
    setConfirm(generated);
    setConfirmDirty(false);
  };

  const validate = (): string | null => {
    if (name.trim().length < 2 || name.trim().length > 60) {
      return 'Please enter your name (2-60 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (password.length < 10) return 'Password must be at least 10 characters.';
    if (!/[a-z]/.test(password)) return 'Password needs at least one lowercase letter.';
    if (!/[A-Z]/.test(password)) return 'Password needs at least one uppercase letter.';
    if (!/[0-9]/.test(password)) return 'Password needs at least one digit.';
    if (password !== confirm) return 'Passwords do not match.';
    return null;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (mode === 'register') {
      const problem = validate();
      if (problem) {
        setError(problem);
        return;
      }
    } else if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const path = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        mode === 'register'
          ? { name: name.trim(), email: email.trim().toLowerCase(), password }
          : { email: email.trim().toLowerCase(), password };
      const data = await api<{ user: User }>(path, { method: 'POST', json: body });
      setUser(data.user);
      closeAuth();
      setPassword('');
      setConfirm('');
      setError(null);
      if (mode === 'register') {
        toast.success('Welcome to LifeOS', { description: 'Your free account is ready.' });
      } else {
        toast.success(`Welcome back, ${data.user.name.split(' ')[0]}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          closeAuth();
          setError(null);
        }
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
            {mode === 'register' ? 'Create your free account' : 'Welcome back'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'register'
              ? 'Save helpful guides, keep tool scenarios and join the community.'
              : 'Sign in to pick up where you left off.'}
          </DialogDescription>
        </DialogHeader>

        {notice && (
          <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Tabs value={mode} onValueChange={(value) => openAuth(value as 'login' | 'register')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Sign in</TabsTrigger>
            <TabsTrigger value="register">Create account</TabsTrigger>
          </TabsList>

          <TabsContent value="login" className="mt-4">
            <form onSubmit={submit} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-password">Password</Label>
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="register" className="mt-4">
            <form onSubmit={submit} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="register-name">Name</Label>
                <Input
                  id="register-name"
                  autoComplete="name"
                  placeholder="Sam Smith"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="register-email">Email</Label>
                <Input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <PasswordField
                id="register-password"
                label="Password"
                value={password}
                onChange={handlePasswordChange}
                onGenerated={handleGenerated}
              />
              <div className="space-y-2">
                <Label htmlFor="register-confirm">Confirm password</Label>
                <Input
                  id="register-confirm"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  value={confirm}
                  onChange={(e) => {
                    setConfirm(e.target.value);
                    setConfirmDirty(true);
                  }}
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Creating account...' : 'Create free account'}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                By creating an account you agree to our{' '}
                <button
                  type="button"
                  className="text-primary underline-offset-2 hover:underline"
                  onClick={() => {
                    closeAuth();
                    navigate('privacy');
                  }}
                >
                  privacy policy
                </button>
                . No credit card required.
              </p>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
