import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Globe2,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useGlobalReach } from '../context/GlobalReachContext';

export type AuthMode = 'login' | 'register' | 'forgot-password';

interface AuthViewsProps {
  mode: AuthMode;
  redirectNotice?: string;
  onNavigateAuth: (mode: AuthMode) => void;
  onBackHome: () => void;
  onAuthSuccess: () => void;
}

export const AuthViews: React.FC<AuthViewsProps> = ({
  mode,
  redirectNotice,
  onNavigateAuth,
  onBackHome,
  onAuthSuccess,
}) => {
  const { signInWithGoogle } = useGlobalReach();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleAuth = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
      onAuthSuccess();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to complete sign-in.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing authentication.');
      } else if (msg.includes('popup-blocked')) {
        setError(
          'Your browser blocked the sign-in popup. Allow popups for this site and try again.',
        );
      } else {
        setError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F0C29] via-[#1B1752] to-[#261E6E] text-white flex flex-col relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-32 w-[500px] h-[500px] rounded-full bg-[#635BFF]/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-32 w-[520px] h-[520px] rounded-full bg-[#53B9F5]/25 blur-3xl"
      />

      <header className="relative z-10 px-4 sm:px-8 h-16 flex items-center justify-between max-w-6xl w-full mx-auto">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-medium text-indigo-100 hover:text-white whitespace-nowrap shrink-0"
        >
          <ArrowLeft size={16} />
          Back to Home
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          <Globe2 size={18} className="text-[#70DCC0]" />
          GLOBALREACH
        </button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white text-[#252447] rounded-2xl border border-indigo-200 shadow-2xl shadow-indigo-950/40 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#635BFF]">
              <ShieldCheck size={15} />
              Secured Private Workspace
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              Per-User Cloud Isolation
            </span>
          </div>

          {redirectNotice && (
            <div className="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-medium text-sky-900">
              {redirectNotice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          {mode === 'forgot-password' ? (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#252447]">
                  Account Recovery
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  GLOBALREACH uses Google Sign-In authentication. Password recovery is managed directly through your Google Account security settings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateAuth('login')}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-[#635BFF] to-[#53B9F5] hover:opacity-95"
              >
                Return to Sign In
              </button>
            </div>
          ) : (
            <>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#252447]">
                  {mode === 'register'
                    ? 'Create Your GLOBALREACH Workspace'
                    : 'Sign In to GLOBALREACH'}
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  {mode === 'register'
                    ? 'Start managing international buyers, Market Intelligence, Opportunity Radar, and Excel exports with persistent cloud storage.'
                    : 'Access your private buyer database, market insights, workflow automations, and export history.'}
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#53B9F5] text-white text-sm font-semibold shadow-lg shadow-[#635BFF]/25 hover:opacity-95 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2.5"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                  {isSubmitting
                    ? 'Connecting to Google...'
                    : mode === 'register'
                      ? 'Get Started with Google'
                      : 'Continue with Google'}
                </button>
              </div>

              <div className="bg-[#F3F1FF] border border-indigo-200/80 rounded-xl p-4 space-y-2.5 text-xs text-[#252447]">
                <div className="font-semibold flex items-center gap-1.5">
                  <Sparkles size={14} className="text-[#635BFF]" />
                  Included in Your Workspace
                </div>
                <ul className="space-y-1.5 text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={13} className="text-[#0F766E] shrink-0" />
                    Persistent cloud database synced across sessions
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={13} className="text-[#0F766E] shrink-0" />
                    API Export, Manual Entry, &amp; .xlsx / .csv / .pdf reports
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={13} className="text-[#0F766E] shrink-0" />
                    Market Intelligence, Opportunity Radar &amp; Workflow Rules
                  </li>
                </ul>
              </div>

              <div className="pt-1 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Lock size={12} className="text-[#635BFF]" />
                  Verified OAuth session
                </span>
                {mode === 'login' ? (
                  <button
                    type="button"
                    onClick={() => onNavigateAuth('register')}
                    className="font-semibold text-[#635BFF] hover:text-[#4B44D6]"
                  >
                    New workspace? Get started
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigateAuth('login')}
                    className="font-semibold text-[#635BFF] hover:text-[#4B44D6]"
                  >
                    Already have access? Sign in
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
