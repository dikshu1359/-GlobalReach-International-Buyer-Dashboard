import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useGlobalReach } from '../context/GlobalReachContext';

export type AuthMode = 'login' | 'register' | 'forgot-password' | 'reset-password';

interface AuthViewsProps {
  mode: AuthMode;
  redirectNotice?: string;
  initialResetToken?: string;
  onNavigateAuth: (mode: AuthMode) => void;
  onBackHome: () => void;
  onAuthSuccess: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validatePasswordClient(pw: string): string | null {
  if (pw.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Z]/.test(pw)) return 'Include at least one uppercase letter.';
  if (!/[a-z]/.test(pw)) return 'Include at least one lowercase letter.';
  if (!/[0-9]/.test(pw)) return 'Include at least one number.';
  return null;
}

export const AuthViews: React.FC<AuthViewsProps> = ({
  mode,
  redirectNotice,
  initialResetToken = '',
  onNavigateAuth,
  onBackHome,
  onAuthSuccess,
}) => {
  const {
    login,
    register,
    forgotPassword,
    resetPassword,
    capabilities,
  } = useGlobalReach();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [resetToken, setResetToken] = useState(initialResetToken);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setError('');
    setPassword('');
    setConfirmPassword('');
    if (mode !== 'login') {
      setSuccessMsg('');
    }
  }, [mode]);

  useEffect(() => {
    if (initialResetToken) {
      setResetToken(initialResetToken);
    }
  }, [initialResetToken]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email: trimmedEmail, password, rememberMe });
      onAuthSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    const pwError = validatePasswordClient(password);
    if (pwError) {
      setError(pwError);
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const msg = await register({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
        confirmPassword,
      });
      setPassword('');
      setConfirmPassword('');
      onNavigateAuth('login');
      setSuccessMsg(
        msg || 'Account created successfully. Sign in with your email and password.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const msg = await forgotPassword(trimmedEmail);
      setSuccessMsg(msg);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to initiate password reset.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!resetToken.trim()) {
      setError('A valid password reset token is required.');
      return;
    }
    const pwError = validatePasswordClient(password);
    if (pwError) {
      setError(pwError);
      return;
    }
    if (password !== confirmPassword) {
      setError('New password and Confirm Password do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const msg = await resetPassword({
        token: resetToken.trim(),
        password,
        confirmPassword,
      });
      setPassword('');
      setConfirmPassword('');
      onNavigateAuth('login');
      setSuccessMsg(msg);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to reset password.',
      );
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
        <div className="w-full max-w-md bg-white text-[#252447] rounded-2xl border border-indigo-200 shadow-2xl shadow-indigo-950/40 p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#635BFF]">
              <ShieldCheck size={15} />
              Secured Private Workspace
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              Per-User MongoDB Isolation
            </span>
          </div>

          {!capabilities.mongoConfigured && (
            <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
              {capabilities.mongoDiagnostic ||
                'Server database setup required: configure MONGODB_URI in your backend environment variables to persist accounts and workspaces.'}
            </div>
          )}

          {redirectNotice && (
            <div className="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-medium text-sky-900">
              {redirectNotice}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800"
            >
              {successMsg}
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

          {mode === 'forgot-password' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#252447]">
                  Forgot Password
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Enter your registered email address to receive a secure, time-limited password reset link.
                </p>
              </div>

              {!capabilities.emailSendingConfigured && (
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Email delivery (<code className="font-mono">EMAIL_SERVICE_CONFIG</code>) is not configured on the server. Password reset emails require Resend or SMTP configuration.
                </div>
              )}

              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-[#635BFF] to-[#53B9F5] hover:opacity-95 disabled:opacity-60"
              >
                {isSubmitting ? 'Sending Reset Link...' : 'Send Reset Link'}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateAuth('login')}
                  className="font-semibold text-[#635BFF] hover:text-[#4B44D6]"
                >
                  Back to Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('reset-password')}
                  className="text-slate-500 hover:text-[#252447]"
                >
                  Have a reset token?
                </button>
              </div>
            </form>
          )}

          {mode === 'reset-password' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#252447]">
                  Set New Password
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Enter your reset token and choose a strong new password for your GLOBALREACH account.
                </p>
              </div>

              <div>
                <label
                  htmlFor="reset-token"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Reset Token
                </label>
                <div className="relative">
                  <KeyRound
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="reset-token"
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste token from reset link"
                    className="w-full pl-9 pr-3 py-2.5 text-sm font-mono bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  New Password
                </label>
                <div className="relative">
                  <Lock
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower & number"
                    className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#252447]"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="reset-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#252447]"
                  >
                    {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-[#635BFF] to-[#53B9F5] hover:opacity-95 disabled:opacity-60"
              >
                {isSubmitting ? 'Updating Password...' : 'Update Password'}
              </button>

              <div className="text-xs text-center pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateAuth('login')}
                  className="font-semibold text-[#635BFF] hover:text-[#4B44D6]"
                >
                  Return to Sign In
                </button>
              </div>
            </form>
          )}

          {mode === 'login' && (
            <>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#252447]">
                  Sign In to GLOBALREACH
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Access your private buyer database, market insights, workflow automations, and export history.
                </p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#252447]"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-indigo-300 text-[#635BFF] focus:ring-[#635BFF]"
                    />
                    <span>Remember me (30 days)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth('forgot-password')}
                    className="font-semibold text-[#635BFF] hover:text-[#4B44D6]"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#53B9F5] text-white text-sm font-semibold shadow-lg shadow-[#635BFF]/25 hover:opacity-95 transition-opacity disabled:opacity-60"
                >
                  {isSubmitting ? 'Signing In...' : 'Sign In'}
                </button>
              </form>

              <div className="bg-[#F3F1FF] border border-indigo-200/80 rounded-xl p-4 space-y-2.5 text-xs text-[#252447]">
                <div className="font-semibold flex items-center gap-1.5">
                  <Sparkles size={14} className="text-[#635BFF]" />
                  Included in Your Workspace
                </div>
                <ul className="space-y-1.5 text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={13} className="text-[#0F766E] shrink-0" />
                    Persistent MongoDB workspace synced across sessions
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
                  HTTP-only secure session
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('register')}
                  className="font-semibold text-[#635BFF] hover:text-[#4B44D6]"
                >
                  New workspace? Create account
                </button>
              </div>
            </>
          )}

          {mode === 'register' && (
            <>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#252447]">
                  Create Your GLOBALREACH Workspace
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Start managing international buyers, Market Intelligence, Opportunity Radar, and Excel exports with persistent cloud storage.
                </p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="reg-fullname"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="reg-fullname"
                      type="text"
                      required
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="reg-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 chars, upper, lower & number"
                      className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#252447]"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm-password"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="reg-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#F5F4FF] border border-indigo-200 rounded-xl focus:outline-none focus:border-[#635BFF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#252447]"
                    >
                      {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500">
                  Use at least 8 characters with an uppercase letter, lowercase letter, and number.
                </p>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#53B9F5] text-white text-sm font-semibold shadow-lg shadow-[#635BFF]/25 hover:opacity-95 transition-opacity disabled:opacity-60"
                >
                  {isSubmitting ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>

              <div className="pt-1 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Lock size={12} className="text-[#635BFF]" />
                  Encrypted password hashing
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('login')}
                  className="font-semibold text-[#635BFF] hover:text-[#4B44D6]"
                >
                  Already have access? Sign in
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
