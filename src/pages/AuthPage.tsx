import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import campusHeroImg from '../assets/images/campus_care_hero_1797806020728.jpg';
import { useAuth } from '../components/AuthProvider';

export function AuthPage() {
  const {
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resetPassword,
    signingIn,
    authError,
    clearAuthError,
  } = useAuth();

  const [portal, setPortal] = useState<'student' | 'admin'>('student');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handlePortalSwitch = (next: 'student' | 'admin') => {
    setPortal(next);
    setLocalError('');
    setStatusMessage('');
    clearAuthError();
  };

  const handleModeSwitch = (next: 'signin' | 'signup') => {
    setMode(next);
    setLocalError('');
    setStatusMessage('');
    setConfirmPassword('');
    clearAuthError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    setStatusMessage('');
    clearAuthError();

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup') {
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match.');
        return;
      }
      const res = await registerWithEmail(cleanEmail, password, portal);
      if (res.ok && res.message) {
        setStatusMessage(res.message);
      }
      return;
    }

    const res = await signInWithEmail(cleanEmail, password, portal);
    if (res.ok && res.message) {
      setStatusMessage(res.message);
    }
  };

  const handleForgotPassword = async () => {
    setLocalError('');
    setStatusMessage('');
    clearAuthError();
    setResetBusy(true);
    try {
      const res = await resetPassword(email);
      if (res.ok && res.message) {
        setStatusMessage(res.message);
      }
    } finally {
      setResetBusy(false);
    }
  };

  const displayedError = localError || authError;

  return (
    <div className="min-h-screen flex items-stretch bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Left campus photograph */}
      <div className="hidden lg:flex relative flex-1 max-w-[56%] overflow-hidden bg-[#17243b]">
        {!imgFailed ? (
          <img
            src={campusHeroImg}
            alt="Campus Care university courtyard at dusk"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#17243b] via-[#1f3459] to-[#0f172a]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a]/90 via-[#0f172a]/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white max-w-xl">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-10 h-10 rounded-lg bg-[#3569e8] font-display font-bold text-xl flex items-center justify-center">
              C
            </span>
            <span className="font-display text-2xl font-bold tracking-tight">
              Campus<span className="text-[#75a0ff]">Care</span>
            </span>
          </div>
          <h2 className="font-display text-3xl font-bold leading-tight mb-3 text-balance">
            Report, track, and resolve campus issues in one place.
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            Built for students and campus administrators to keep classrooms, labs, libraries, and hostels running smoothly with transparent progress updates.
          </p>
        </div>
      </div>

      {/* Right auth section */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 overflow-y-auto">
        <div className="w-full max-w-md py-4">
          <div className="lg:hidden flex items-center gap-3 mb-7">
            <span className="w-9 h-9 rounded-lg bg-[#3569e8] text-white font-display font-bold text-lg flex items-center justify-center">
              C
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Campus<span className="text-[#3569e8] dark:text-[#75a0ff]">Care</span>
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mb-2">
            {portal === 'admin'
              ? mode === 'signup'
                ? 'Admin register'
                : 'Admin sign in'
              : mode === 'signup'
              ? 'Create account'
              : 'Sign in'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            {portal === 'admin'
              ? 'Sign in with your administrator email and password or Google account.'
              : 'Enter your email and password or continue with Google to report and track campus issues.'}
          </p>

          {/* Portal switcher */}
          <div
            role="tablist"
            aria-label="Select portal"
            className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={portal === 'student'}
              onClick={() => handlePortalSwitch('student')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                portal === 'student'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Student Portal</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={portal === 'admin'}
              onClick={() => handlePortalSwitch('admin')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                portal === 'admin'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Admin Portal</span>
            </button>
          </div>

          {displayedError && (
            <div className="mb-4 flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayedError}</span>
            </div>
          )}

          {statusMessage && (
            <div className="mb-4 flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Email & Password Form */}
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Email ID
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={portal === 'admin' ? 'admin@college.edu' : 'Enter your email address'}
                required
                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => void handleForgotPassword()}
                    disabled={resetBusy}
                    className="text-xs font-medium text-[#3569e8] dark:text-blue-400 hover:underline cursor-pointer disabled:opacity-60"
                  >
                    {resetBusy ? 'Sending...' : 'Forgot Password?'}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full h-11 pl-3.5 pr-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-confirm"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="auth-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  required
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full h-11 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {signingIn
                ? 'Please wait...'
                : mode === 'signup'
                ? portal === 'admin'
                  ? 'Create Admin Account'
                  : 'Create Student Account'
                : portal === 'admin'
                ? 'Log in as Admin'
                : 'Log in'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-600 dark:text-slate-400">
            {mode === 'signin' ? (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signup')}
                  className="font-semibold text-[#3569e8] dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {portal === 'admin' ? 'Register as Admin' : 'Student register'}
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signin')}
                  className="font-semibold text-[#3569e8] dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Log in
                </button>
              </>
            )}
          </p>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3">
            <span className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
            <span className="text-xs text-slate-400">or</span>
            <span className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
          </div>

          <button
            type="button"
            onClick={() => void signInWithGoogle(portal)}
            disabled={signingIn}
            className="w-full h-11 flex items-center justify-center gap-3 rounded-lg bg-[#17243b] hover:bg-[#223554] dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1H12v2.98h5.37c-.23 1.5-1.74 4.4-5.37 4.4-3.23 0-5.86-2.67-5.86-5.98s2.63-5.98 5.86-5.98c1.84 0 3.07.78 3.77 1.46l2.57-2.48C16.69 3.96 14.55 3 12 3 7.03 3 3 7.03 3 12s4.03 9 9 9c5.2 0 8.64-3.65 8.64-8.79 0-.59-.06-1.04-.14-1.11z"
              />
            </svg>
            <span>
              {portal === 'admin' ? 'Continue as Admin with Google' : 'Continue with Google'}
            </span>
          </button>

          <p className="mt-5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed text-center">
            {portal === 'admin'
              ? 'New staff accounts submit an Admin Access Request after verifying their email for approval by an existing administrator.'
              : 'New students complete their enrollment profile after verifying their email address.'}
          </p>
        </div>
      </div>
    </div>
  );
}
