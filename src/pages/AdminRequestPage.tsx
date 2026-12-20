import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { AdminRequest, LIMITS, UserPrivateContact, UserProfile } from '../types';
import { fetchMyAdminRequest, submitAdminRequest } from '../lib/firestore';
import { formatDateTime } from '../lib/firebase';
import { StatusText } from '../components/ui/StatusText';
import { useToast } from '../components/ui/Toast';

interface AdminRequestPageProps {
  profile: UserProfile;
  contact: UserPrivateContact | null;
}

export function AdminRequestPage({ profile, contact }: AdminRequestPageProps) {
  const { showToast } = useToast();
  const [existingReq, setExistingReq] = useState<AdminRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState(profile.fullName);
  const [staffId, setStaffId] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchMyAdminRequest(profile.uid)
      .then((req) => {
        if (!active) return;
        setExistingReq(req);
        if (req) {
          setFullName(req.fullName);
          setStaffId(req.staffId);
          setDepartment(req.department);
          setDesignation(req.designation);
          setReason(req.reason);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (
      fullName.trim().length < 2 ||
      staffId.trim().length < 2 ||
      department.trim().length < 2 ||
      designation.trim().length < 2 ||
      reason.trim().length < LIMITS.reasonMin
    ) {
      setError('Please complete every field before submitting your request.');
      return;
    }

    setSubmitting(true);
    try {
      await submitAdminRequest({
        uid: profile.uid,
        fullName: fullName.trim(),
        staffId: staffId.trim(),
        department: department.trim(),
        designation: designation.trim(),
        reason: reason.trim(),
        email: contact?.email,
      });
      const updated = await fetchMyAdminRequest(profile.uid);
      setExistingReq(updated);
      showToast('Admin access request submitted for review.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8">
        <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded mb-4 animate-pulse" />
        <div className="h-24 bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Request administrator access
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Campus faculty and maintenance coordinators can apply to manage reported complaints. An existing administrator must approve every request.
        </p>
      </div>

      {existingReq && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#3569e8]" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Current application status
              </h2>
            </div>
            <StatusText status={existingReq.status} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-nums mb-2">
            Staff ID: {existingReq.staffId} · {existingReq.department} · Updated {formatDateTime(existingReq.updatedAt)}
          </p>
          {existingReq.adminNote && (
            <p className="text-sm text-slate-700 dark:text-slate-300 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              Reviewer note: {existingReq.adminNote}
            </p>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="adm-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              id="adm-name"
              type="text"
              maxLength={LIMITS.fullNameMax}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              required
            />
          </div>
          <div>
            <label htmlFor="adm-staffId" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Staff / Faculty ID
            </label>
            <input
              id="adm-staffId"
              type="text"
              maxLength={40}
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              placeholder="e.g. FAC-204"
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 font-mono-nums"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="adm-dept" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Department
            </label>
            <input
              id="adm-dept"
              type="text"
              maxLength={LIMITS.departmentMax}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Maintenance / MCA"
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              required
            />
          </div>
          <div>
            <label htmlFor="adm-role" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Designation
            </label>
            <input
              id="adm-role"
              type="text"
              maxLength={LIMITS.designationMax}
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g. Lab Coordinator"
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="adm-reason" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Reason for Admin Access
          </label>
          <textarea
            id="adm-reason"
            rows={4}
            maxLength={LIMITS.reasonMax}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Describe which buildings or departments you oversee..."
            className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 resize-none"
            required
          />
        </div>

        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Submitting...'
              : existingReq?.status === 'Pending'
              ? 'Update request'
              : 'Submit admin request'}
          </button>
        </div>
      </form>
    </div>
  );
}
