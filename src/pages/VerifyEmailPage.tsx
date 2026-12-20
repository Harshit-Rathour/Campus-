import { useState } from 'react';
import { MailCheck, RefreshCw, LogOut } from 'lucide-react';
import { useAuth } from '../components/AuthProvider';

export function VerifyEmailPage() {
  const {
    firebaseUser,
    resendVerificationEmail,
    refreshVerificationStatus,
    signOut,
  } = useAuth();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [isError, setIsError] = useState(false);

  const handleCheck = async () => {
    setBusy(true);
    setFeedback('');
    setIsError(false);
    try {
      const res = await refreshVerificationStatus();
      if (res.message) {
        setFeedback(res.message);
        setIsError(!res.ok);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    setFeedback('');
    setIsError(false);
    try {
      const res = await resendVerificationEmail();
      if (res.message) {
        setFeedback(res.message);
        setIsError(!res.ok);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f6f8fc] dark:bg-slate-950 p-6">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-[#eaf0ff] dark:bg-blue-950 text-[#3569e8] dark:text-blue-400 flex items-center justify-center mb-4">
          <MailCheck className="w-6 h-6" />
        </div>
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
          Verify your email address
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
          We sent a verification link to{' '}
          <strong className="text-slate-900 dark:text-slate-100">
            {firebaseUser?.email}
          </strong>
          . Click the link in your inbox, then continue below.
        </p>

        {feedback && (
          <p
            className={`text-xs mb-4 px-3 py-2.5 rounded-lg ${
              isError
                ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {feedback}
          </p>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleCheck()}
            className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
            <span>I&apos;ve Verified — Continue</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleResend()}
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
          >
            Resend Verification Email
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full h-10 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
