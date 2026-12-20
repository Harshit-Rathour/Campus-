import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, LogOut } from 'lucide-react';
import { COURSE_OPTIONS, LIMITS, YEAR_OPTIONS } from '../types';
import { getFriendlyErrorMessage, isBootstrappedAdminEmail } from '../lib/firebase';
import { registerStudentAccount } from '../lib/firestore';
import { useAuth } from '../components/AuthProvider';
import { useToast } from '../components/ui/Toast';

export function StudentRegistrationPage() {
  const { firebaseUser, signOut, refreshUserData, preferredPortal } = useAuth();
  const { showToast } = useToast();

  const isBootstrapped = isBootstrappedAdminEmail(
    firebaseUser?.email,
    firebaseUser?.emailVerified
  );

  const [fullName, setFullName] = useState(firebaseUser?.displayName || '');
  const [enrollment, setEnrollment] = useState(isBootstrapped ? 'MCA2024001' : '');
  const [course, setCourse] = useState(isBootstrapped ? 'MCA' : '');
  const [year, setYear] = useState(isBootstrapped ? '1st Year' : '');
  const [phone, setPhone] = useState('');
  const [hostel, setHostel] = useState('');
  const [city, setCity] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < LIMITS.fullNameMin || fullName.trim().length > LIMITS.fullNameMax) {
      next.fullName = 'Enter your full name (2 to 80 characters).';
    }
    if (!isBootstrapped && enrollment.trim().length < 3) {
      next.enrollment = 'Enter a valid college enrollment number.';
    }
    if (!isBootstrapped && !course) {
      next.course = 'Select your course.';
    }
    if (!isBootstrapped && !year) {
      next.year = 'Select your academic year.';
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length > 0 && digits.length !== 10) {
      next.phone = 'Enter a 10-digit mobile number or leave blank.';
    }
    if (!terms) {
      next.terms = 'Please agree to the Campus Care terms to continue.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !validate()) return;

    setSubmitting(true);
    try {
      await registerStudentAccount({
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        fullName: fullName.trim(),
        enrollment: enrollment.trim() || 'ADMIN-001',
        course: course || 'MCA',
        year: year || '1st Year',
        phone: phone.replace(/\D/g, '').slice(0, 10),
        hostel: hostel.trim(),
        city: city.trim(),
        isNewAdminBootstrap: isBootstrapped,
      });
      await refreshUserData();
      showToast(
        isBootstrapped
          ? 'Administrator account activated.'
          : 'Student account created. Welcome to Campus Care!',
        'success'
      );
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Registration failed.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8fc] dark:bg-slate-950 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-9">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-8 h-8 rounded-lg bg-[#3569e8] text-white font-display font-bold flex items-center justify-center">
                C
              </span>
              <span className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Campus<span className="text-[#3569e8] dark:text-[#75a0ff]">Care</span>
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              {isBootstrapped ? 'Complete administrator setup' : 'Create your student profile'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Signed in as <span className="font-medium text-slate-900 dark:text-slate-200">{firebaseUser?.email}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>

        {isBootstrapped && (
          <div className="mb-6 flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Your verified owner email grants full Administrator Console access in addition to the Student workspace.
            </span>
          </div>
        )}

        {!isBootstrapped && preferredPortal === 'admin' && (
          <div className="mb-6 flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Complete this profile first, then open <strong>Admin Access</strong> from the sidebar to request administrator approval.
            </span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <div>
            <label htmlFor="reg-fullName" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              id="reg-fullName"
              type="text"
              maxLength={LIMITS.fullNameMax}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
            {errors.fullName && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.fullName}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-enrollment" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {isBootstrapped ? 'Staff / Enrollment ID' : 'Enrollment Number'}
              </label>
              <input
                id="reg-enrollment"
                type="text"
                maxLength={LIMITS.enrollmentMax}
                value={enrollment}
                onChange={(e) => setEnrollment(e.target.value)}
                placeholder="e.g. MCA2024001"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 font-mono-nums"
              />
              {errors.enrollment && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.enrollment}</p>}
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Mobile Number (optional)
              </label>
              <input
                id="reg-phone"
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="10-digit number"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 font-mono-nums"
              />
              {errors.phone && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.phone}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-course" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Course
              </label>
              <select
                id="reg-course"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">Select course</option>
                {COURSE_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {errors.course && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.course}</p>}
            </div>

            <div>
              <label htmlFor="reg-year" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Year
              </label>
              <select
                id="reg-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">Select year</option>
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              {errors.year && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.year}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-hostel" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Hostel / Residence (optional)
              </label>
              <input
                id="reg-hostel"
                type="text"
                maxLength={LIMITS.hostelMax}
                value={hostel}
                onChange={(e) => setHostel(e.target.value)}
                placeholder="e.g. Hostel Block A"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="reg-city" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                City (optional)
              </label>
              <input
                id="reg-city"
                type="text"
                maxLength={LIMITS.cityMax}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Agra, Uttar Pradesh"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="flex items-start gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={terms}
                onChange={(e) => setTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#3569e8]"
              />
              <span className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                I confirm these details are accurate and agree to the college guidelines for submitting campus reports on Campus Care.
              </span>
            </label>
            {errors.terms && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.terms}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  );
}
