import React, { useState } from 'react';
import { Pencil, ShieldCheck } from 'lucide-react';
import {
  AppPage,
  COURSE_OPTIONS,
  CampusIssue,
  LIMITS,
  UserPrivateContact,
  UserProfile,
  YEAR_OPTIONS,
} from '../types';
import { updateUserProfileAndContact } from '../lib/firestore';
import { useToast } from '../components/ui/Toast';

interface ProfilePageProps {
  profile: UserProfile;
  contact: UserPrivateContact | null;
  isAdmin: boolean;
  issues: CampusIssue[];
  onRefreshAccount: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
}

export function ProfilePage({
  profile,
  contact,
  isAdmin,
  issues,
  onRefreshAccount,
  onNavigate,
}: ProfilePageProps) {
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState(profile.fullName);
  const [enrollment, setEnrollment] = useState(profile.enrollment);
  const [phone, setPhone] = useState(contact?.phone || '');
  const [course, setCourse] = useState(profile.course || 'MCA');
  const [year, setYear] = useState(profile.year || '1st Year');
  const [department, setDepartment] = useState(profile.department);
  const [designation, setDesignation] = useState(profile.designation);
  const [hostel, setHostel] = useState(profile.hostel);
  const [city, setCity] = useState(profile.city);
  const [bio, setBio] = useState(profile.bio);

  const total = issues.length;
  const pending = issues.filter((i) => i.status === 'Pending' || i.status === 'Under Review').length;
  const resolved = issues.filter((i) => i.status === 'Resolved').length;

  const cancelEdit = () => {
    setFullName(profile.fullName);
    setEnrollment(profile.enrollment);
    setPhone(contact?.phone || '');
    setCourse(profile.course || 'MCA');
    setYear(profile.year || '1st Year');
    setDepartment(profile.department);
    setDesignation(profile.designation);
    setHostel(profile.hostel);
    setCity(profile.city);
    setBio(profile.bio);
    setEditing(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showToast('Full name must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfileAndContact(
        profile.uid,
        {
          fullName: fullName.trim(),
          enrollment: enrollment.trim(),
          course,
          year,
          department: department.trim(),
          designation: designation.trim(),
          hostel: hostel.trim(),
          city: city.trim(),
          bio: bio.trim(),
        },
        phone.replace(/\D/g, '').slice(0, 10),
        contact?.email || ''
      );
      await onRefreshAccount();
      setEditing(false);
      showToast('Profile saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            My Profile
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Keep your academic and contact details current so campus staff can reach you easily.
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-4 h-4" />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-6 items-start">
        {/* Profile Summary Card */}
        <aside className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-[#e2eaff] dark:bg-blue-950 text-[#315ec7] dark:text-blue-300 font-display text-2xl font-bold flex items-center justify-center mx-auto mb-4">
            {profile.initials}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {profile.fullName}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isAdmin ? profile.designation || 'Administrator' : `${profile.course} Student`}
          </p>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-2">
            {profile.status} Account · {isAdmin ? 'Admin Role' : 'Student Role'}
          </p>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs text-left">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">ID</span>
              <span className="font-mono-nums font-semibold text-slate-900 dark:text-slate-100">
                {profile.enrollment || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">Course</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{profile.course || '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">Year</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{profile.year || '—'}</span>
            </div>
          </div>

          {!isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin-request')}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Request Admin Access</span>
            </button>
          )}
        </aside>

        {/* Right details */}
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 text-center">
              <p className="font-mono-nums text-2xl font-bold text-slate-900 dark:text-slate-100">{total}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Total Issues</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 text-center">
              <p className="font-mono-nums text-2xl font-bold text-slate-900 dark:text-slate-100">{pending}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Pending</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 text-center">
              <p className="font-mono-nums text-2xl font-bold text-slate-900 dark:text-slate-100">{resolved}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Resolved</p>
            </div>
          </div>

          <form
            onSubmit={(e) => void handleSave(e)}
            className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Personal Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.fullNameMax}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={!editing}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:bg-slate-50 dark:disabled:bg-slate-900/60 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Student / Staff ID
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.enrollmentMax}
                  value={enrollment}
                  onChange={(e) => setEnrollment(e.target.value)}
                  disabled={!editing}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:bg-slate-50 dark:disabled:bg-slate-900/60 text-sm font-mono-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address (Private)
                </label>
                <input
                  type="email"
                  value={contact?.email || ''}
                  disabled
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-sm text-slate-500 dark:text-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Phone Number (Private)
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  disabled={!editing}
                  placeholder="10-digit mobile"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:bg-slate-50 dark:disabled:bg-slate-900/60 text-sm font-mono-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Course
                </label>
                <select
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  disabled={!editing}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:bg-slate-50 dark:disabled:bg-slate-900/60 text-sm text-slate-900 dark:text-slate-100"
                >
                  {COURSE_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Year
                </label>
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  disabled={!editing}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:bg-slate-50 dark:disabled:bg-slate-900/60 text-sm text-slate-900 dark:text-slate-100"
                >
                  {YEAR_OPTIONS.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Hostel / Residence
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.hostelMax}
                  value={hostel}
                  onChange={(e) => setHostel(e.target.value)}
                  disabled={!editing}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:bg-slate-50 dark:disabled:bg-slate-900/60 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.cityMax}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  disabled={!editing}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:bg-slate-50 dark:disabled:bg-slate-900/60 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {isAdmin && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Department
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.departmentMax}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    disabled={!editing}
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:bg-slate-50 dark:disabled:bg-slate-900/60 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Designation
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.designationMax}
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    disabled={!editing}
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:bg-slate-50 dark:disabled:bg-slate-900/60 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                About Me
              </label>
              <textarea
                rows={3}
                maxLength={LIMITS.bioMax}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                disabled={!editing}
                className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:bg-slate-50 dark:disabled:bg-slate-900/60 text-sm text-slate-900 dark:text-slate-100 resize-none"
              />
            </div>

            {editing && (
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  disabled={saving}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
