import React, { useEffect, useState } from 'react';
import { ArrowLeft, MailCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';

type AuthMode = 'login' | 'signup' | 'reset';

export function AuthPage() {
  const {
    firebaseUser,
    needsEmailVerification,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    resendVerification,
    refreshProfile,
    logout,
  } = useAuth();
  const { navigate } = useRouter();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (firebaseUser && firebaseUser.emailVerified) {
      navigate('/dashboard');
    }
  }, [firebaseUser, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email.trim(), password);
      } else if (mode === 'signup') {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        await signUpWithEmail(name, email.trim(), password);
        setNotice('Account created. Check your inbox and verify your email address before entering the workspace.');
      } else {
        await sendPasswordReset(email.trim());
        setNotice('Password reset instructions sent to your email.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method). Use "Continue with Google" below or enable Email/Password in Firebase Console.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  if (needsEmailVerification && firebaseUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 p-6">
        <div className="max-w-md w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8">
          <div className="flex items-center gap-3 text-red-600 mb-3">
            <MailCheck className="w-5 h-5" />
            <h1 className="text-lg font-bold text-neutral-950 dark:text-white">Verify Your Email</h1>
          </div>
          <p className="text-sm text-neutral-600 dark:text-neutral-300 mb-6">
            We sent a verification link to <span className="font-medium text-neutral-950 dark:text-white">{firebaseUser.email}</span>. Click the link in your email, then click Check Verification below.
          </p>
          {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400 mb-4">{notice}</p>}
          <div className="space-y-3">
            <button
              onClick={async () => {
                setBusy(true);
                await refreshProfile();
                setBusy(false);
              }}
              disabled={busy}
              className="w-full py-2.5 px-4 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Check Verification & Enter Studio
            </button>
            <button
              onClick={async () => {
                await resendVerification();
                setNotice('Verification email resent.');
              }}
              className="w-full py-2.5 px-4 text-sm font-medium border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              Resend Verification Email
            </button>
            <button
              onClick={logout}
              className="w-full py-2 text-xs text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
            >
              Use a different account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-center bg-neutral-50 dark:bg-neutral-950 p-6">
      <div className="max-w-md w-full mx-auto">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to TubeBusiness AI Studio
        </button>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">
              {mode === 'login' ? 'Sign in to Studio' : mode === 'signup' ? 'Create your account' : 'Reset password'}
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              {mode === 'login'
                ? 'Access your saved business profile, AI tools, and channel planner.'
                : mode === 'signup'
                ? 'Start with 25 free monthly AI generations and saved projects.'
                : 'Enter your account email to receive a password reset link.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="w-full py-2.5 px-4 text-sm font-medium rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors mb-5"
          >
            Continue with Google
          </button>

          <div className="relative flex py-2 items-center mb-5">
            <div className="flex-grow border-t border-neutral-200 dark:border-neutral-800" />
            <span className="shrink mx-3 text-xs text-neutral-400">or with email</span>
            <div className="flex-grow border-t border-neutral-200 dark:border-neutral-800" />
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="mb-4 p-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-700 dark:text-emerald-300">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Full Name or Channel Owner
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 text-sm font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-60"
            >
              {busy
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400">
            {mode === 'login' ? (
              <>
                <button onClick={() => setMode('signup')} className="hover:text-neutral-950 dark:hover:text-white">
                  Need an account? Sign up
                </button>
                <button onClick={() => setMode('reset')} className="hover:text-neutral-950 dark:hover:text-white">
                  Forgot password?
                </button>
              </>
            ) : (
              <button onClick={() => setMode('login')} className="hover:text-neutral-950 dark:hover:text-white">
                Already have an account? Sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
