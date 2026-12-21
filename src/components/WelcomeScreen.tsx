import { useState } from 'react';
import {
  Eye,
  EyeOff,
  ArrowRight,
  WifiOff,
  CheckCircle2,
  Download,
  Loader2,
  Dumbbell,
  BarChart3,
  Smartphone,
  Trophy,
} from 'lucide-react';
import {
  formatAuthError,
  sendPasswordReset,
  signInWithApple,
  signInWithEmail,
  signInWithGoogle,
  signInWithMicrosoft,
  signUpWithEmail,
} from '../firebase/dataService';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { BrandLogo } from './BrandLogo';

const LAST_EMAIL_KEY = 'bp_last_email';

function readLastEmail(): string {
  try {
    return window.localStorage.getItem(LAST_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveLastEmail(value: string) {
  try {
    const clean = value.trim().slice(0, 120);
    if (clean) window.localStorage.setItem(LAST_EMAIL_KEY, clean);
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

interface WelcomeScreenProps {
  onContinueOffline: () => void;
  onAuthSuccess: (isNewSignup: boolean, displayName?: string) => void;
  onReturnToApp?: () => void;
  returnLabel?: string;
  initialMode?: 'welcome' | 'signin' | 'signup';
}

export function WelcomeScreen({
  onContinueOffline,
  onAuthSuccess,
  onReturnToApp,
  returnLabel = 'Back to Calendar',
  initialMode = 'welcome',
}: WelcomeScreenProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showInstallHint, setShowInstallHint] = useState(false);
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>(
    initialMode === 'signup' ? 'signup' : 'signin',
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState<string>(() => (typeof window !== 'undefined' ? readLastEmail() : ''));
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    if (isIOS || isAndroid) setShowInstallHint(true);
  };

  const handleOAuth = async (
    providerKey: 'google' | 'apple' | 'microsoft',
    label: string,
    fn: () => Promise<{ displayName: string | null; email?: string | null }>,
  ) => {
    setError(null);
    setInfoMsg(null);
    setBusyProvider(providerKey);
    try {
      const user = await fn();
      if (user.email) saveLastEmail(user.email);
      onAuthSuccess(false, user.displayName ?? undefined);
    } catch (err) {
      setError(formatAuthError(err, label));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (authTab === 'signup' && !name.trim()) {
      setError('Please enter your name to create your account.');
      return;
    }

    setBusyProvider('email');
    try {
      if (authTab === 'signup') {
        await signUpWithEmail(cleanEmail, password, name.trim());
        saveLastEmail(cleanEmail);
        onAuthSuccess(true, name.trim());
      } else {
        const user = await signInWithEmail(cleanEmail, password);
        saveLastEmail(cleanEmail);
        onAuthSuccess(false, user.displayName ?? undefined);
      }
    } catch (err) {
      setError(formatAuthError(err, 'Email'));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    setInfoMsg(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter your email address above, then click Forgot password.');
      return;
    }
    setBusyProvider('reset');
    try {
      await sendPasswordReset(cleanEmail);
      setInfoMsg('Password reset link sent! Check your inbox and spam folder.');
    } catch (err) {
      setError(formatAuthError(err, 'Password reset'));
    } finally {
      setBusyProvider(null);
    }
  };

  return (
    <div className="bm-welcome-shell relative flex min-h-screen flex-col overflow-x-hidden bg-[var(--bp-bg)] text-[#F4F8FF]">
      {/* Animated cosmic background: grid, glowing blue particles & ambient orbs */}
      <div aria-hidden="true" className="bp-cosmic-grid pointer-events-none fixed inset-0 opacity-70" />
      <div aria-hidden="true" className="bp-particles-layer pointer-events-none fixed inset-0" />
      <div aria-hidden="true" className="bp-particles-layer-alt pointer-events-none fixed inset-0" />
      <div aria-hidden="true" className="bm-ambient-orb-blue pointer-events-none fixed -left-24 -top-24 h-96 w-96 rounded-full opacity-35 blur-3xl" />
      <div aria-hidden="true" className="bm-ambient-orb-cyan pointer-events-none fixed -bottom-24 -right-24 h-96 w-96 rounded-full opacity-25 blur-3xl" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_440px] lg:gap-14">
          {/* Left Side: Brand Hero & Four Feature Highlights */}
          <div className="space-y-6">
            <div className="bm-welcome-stagger-1">
              <BrandLogo size="hero" />
            </div>

            <div className="bm-welcome-stagger-2 max-w-xl">
              <h1 className="text-balance text-4xl font-extrabold leading-[1.12] tracking-tight text-[#F4F8FF] sm:text-5xl lg:text-[3.4rem]">
                <span className="block">Plan Smart.</span>
                <span className="bm-text-gradient block pb-[0.16em] leading-[1.18]">
                  Build Stronger.
                </span>
              </h1>
              <p className="mt-2.5 text-base leading-relaxed text-[var(--bp-muted)] sm:text-lg">
                Your fitness journey starts here. Plan workouts, build healthy habits, track progress, and become stronger every day.
              </p>
            </div>

            <ul className="bm-welcome-stagger-3 grid gap-3 pt-1 text-sm text-[#F4F8FF]/92 sm:grid-cols-2">
              <li className="flex items-start gap-2.5 rounded-xl border border-[var(--bp-border)]/60 bg-[var(--bp-surface-2)]/60 px-3.5 py-2.5 backdrop-blur-sm">
                <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bp-accent)]" aria-hidden="true" />
                <span>Earn points &amp; level up every week.</span>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl border border-[var(--bp-border)]/60 bg-[var(--bp-surface-2)]/60 px-3.5 py-2.5 backdrop-blur-sm">
                <Dumbbell className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bp-accent-light)]" aria-hidden="true" />
                <span>Customize your workout routines.</span>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl border border-[var(--bp-border)]/60 bg-[var(--bp-surface-2)]/60 px-3.5 py-2.5 backdrop-blur-sm">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bp-accent)]" aria-hidden="true" />
                <span>Install BuildPlan as an app.</span>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl border border-[var(--bp-border)]/60 bg-[var(--bp-surface-2)]/60 px-3.5 py-2.5 backdrop-blur-sm">
                <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
                <span>Track your progress and achievements.</span>
              </li>
            </ul>

            <div className="bm-welcome-stagger-3 flex flex-wrap items-center gap-3 pt-2">
              {onReturnToApp && (
                <button
                  type="button"
                  onClick={onReturnToApp}
                  className="bm-btn-primary inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold"
                >
                  <span>{returnLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              {isInstalled ? (
                <span className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#22C55E]/45 bg-[#15803D]/20 px-5 text-sm font-semibold text-[#86EFAC]">
                  <CheckCircle2 className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                  <span>App installed</span>
                </span>
              ) : (isInstallable || isIOS || isAndroid) && (
                <button
                  type="button"
                  onClick={() => void handleInstallClick()}
                  className="bm-btn-secondary inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
                >
                  <Download className="h-4 w-4 text-[var(--bp-accent-light)]" aria-hidden="true" />
                  <span>Install app</span>
                </button>
              )}
            </div>
            {showInstallHint && (
              <p role="status" className="mt-2 text-sm text-[var(--bp-muted)]">
                {isAndroid
                  ? 'Open the browser menu and choose Install app or Add to Home screen.'
                  : 'In Safari, tap Share, then Add to Home Screen.'}
              </p>
            )}
          </div>

          {/* Auth Card */}
          <div className="bm-welcome-card bp-card rounded-2xl border p-6 backdrop-blur-xl sm:p-7">
            <div
              role="tablist"
              aria-label="Account access"
              className="grid grid-cols-2 rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)]/85 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'signin'}
                onClick={() => {
                  setAuthTab('signin');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`min-h-[38px] rounded-md text-sm font-semibold transition-all duration-200 ${
                  authTab === 'signin'
                    ? 'bg-[var(--bp-strong)] text-[#F2F6FA]'
                    : 'text-[var(--bp-muted)] hover:text-[#F2F6FA]'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'signup'}
                onClick={() => {
                  setAuthTab('signup');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`min-h-[38px] rounded-md text-sm font-semibold transition-all duration-200 ${
                  authTab === 'signup'
                    ? 'bg-[var(--bp-strong)] text-[#F2F6FA]'
                    : 'text-[var(--bp-muted)] hover:text-[#F2F6FA]'
                }`}
              >
                Sign up
              </button>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                disabled={busyProvider !== null}
                onClick={() => handleOAuth('google', 'Google', signInWithGoogle)}
                className="bm-btn-secondary flex min-h-[44px] w-full items-center justify-center gap-3 rounded-lg px-4 text-sm font-semibold disabled:opacity-60"
              >
                {busyProvider === 'google' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--bp-accent-light)]" aria-hidden="true" />
                ) : (
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                )}
                <span>{busyProvider === 'google' ? 'Signing in…' : 'Continue with Google'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => handleOAuth('apple', 'Apple', signInWithApple)}
                  className="bm-btn-secondary flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold disabled:opacity-60"
                >
                  <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                  </svg>
                  <span>{busyProvider === 'apple' ? '…' : 'Apple'}</span>
                </button>

                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => handleOAuth('microsoft', 'Microsoft / Windows', signInWithMicrosoft)}
                  className="bm-btn-secondary flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold disabled:opacity-60"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#F25022" d="M2 2h9.5v9.5H2z" />
                    <path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z" />
                    <path fill="var(--bp-accent)" d="M2 12.5h9.5V22H2z" />
                    <path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z" />
                  </svg>
                  <span>{busyProvider === 'microsoft' ? '…' : 'Windows'}</span>
                </button>
              </div>
            </div>

            <div className="my-5 flex items-center gap-3 text-xs text-[var(--bp-muted)]">
              <span className="h-px flex-1 bg-[var(--bp-border-soft)]" aria-hidden="true" />
              <span>or use email</span>
              <span className="h-px flex-1 bg-[var(--bp-border-soft)]" aria-hidden="true" />
            </div>

            <form
              key={authTab}
              onSubmit={handleEmailSubmit}
              className="bm-auth-switch space-y-3"
            >
              {authTab === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[var(--bp-muted)]">
                    Your name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    maxLength={80}
                    autoComplete="name"
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="mt-1 w-full rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)] px-3.5 py-2.5 text-sm text-[#F2F6FA] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[var(--bp-muted)]">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  autoComplete="email"
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)] px-3.5 py-2.5 text-sm text-[#F2F6FA] placeholder:text-[var(--bp-muted)]/60 focus:border-[var(--bp-accent)] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--bp-muted)]">
                    Password
                  </label>
                  {authTab === 'signin' && (
                    <button
                      type="button"
                      disabled={busyProvider !== null}
                      onClick={() => void handleForgotPassword()}
                      className="text-xs font-semibold text-[var(--bp-accent)] transition-colors hover:text-[var(--bp-accent-light)] hover:underline disabled:opacity-50"
                    >
                      {busyProvider === 'reset' ? 'Sending…' : 'Forgot password?'}
                    </button>
                  )}
                </div>
                <div className="relative mt-1">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)] py-2.5 pl-3.5 pr-10 text-sm text-[#F2F6FA] placeholder:text-[var(--bp-muted)]/60 transition-colors focus:border-[var(--bp-accent)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--bp-muted)] hover:text-[#F2F6FA]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-red-400/35 bg-red-950/30 px-3 py-2 text-xs leading-relaxed text-red-200">
                  {error}
                </p>
              )}
              {infoMsg && (
                <p role="status" className="rounded-lg border border-[#2ECC71]/40 bg-[#1B8A4E]/20 px-3 py-2 text-xs leading-relaxed text-[#F2F6FA]">
                  {infoMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busyProvider !== null}
                className="bm-btn-primary mt-1 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-60"
              >
                {busyProvider === 'email' && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {busyProvider === 'email'
                    ? 'Signing in…'
                    : authTab === 'signup'
                      ? 'Create account'
                      : 'Sign in'}
                </span>
                {busyProvider !== 'email' && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </button>
            </form>

            <div className="mt-5 border-t border-[var(--bp-border)]/70 pt-4">
              <button
                type="button"
                onClick={onContinueOffline}
                className="bm-btn-green flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold sm:text-sm"
              >
                <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Continue as Guest / Offline Mode</span>
              </button>
            </div>
          </div>
        </div>

        {/* Elegant Creator Credit */}
        <footer className="mt-10 flex items-center justify-center gap-4">
          <span className="bp-credit-line w-16 sm:w-28" aria-hidden="true" />
          <p className="whitespace-nowrap text-center text-xs font-medium tracking-wide text-[var(--bp-muted)]">
            Designed &amp; Created by{' '}
            ARIF
          </p>
          <span className="bp-credit-line w-16 sm:w-28" aria-hidden="true" />
        </footer>
      </div>

    </div>
  );
}
