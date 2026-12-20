import React, { useState } from 'react';
import { Upload, CheckCircle2 } from 'lucide-react';
import {
  AppPage,
  CAMPUS_BUILDINGS,
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  IssueCategory,
  IssuePriority,
  LIMITS,
  UserPrivateContact,
  UserProfile,
  UserSettings,
} from '../types';
import { createCampusIssue } from '../lib/firestore';
import { useToast } from '../components/ui/Toast';

interface ReportIssuePageProps {
  profile: UserProfile;
  contact: UserPrivateContact | null;
  settings: UserSettings | null;
  onCreated: (issueCode: string) => Promise<void>;
  onNavigate: (page: AppPage, issueCode?: string) => void;
}

export function ReportIssuePage({
  profile,
  contact,
  settings,
  onCreated,
  onNavigate,
}: ReportIssuePageProps) {
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<IssueCategory | ''>('');
  const [priority, setPriority] = useState<IssuePriority | ''>('');
  const [building, setBuilding] = useState('');
  const [room, setRoom] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [anonymous, setAnonymous] = useState(Boolean(settings?.anonymousReport));
  const [showPhone, setShowPhone] = useState(settings ? settings.showPhone : true);
  const [fileError, setFileError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) {
      setAttachmentName('');
      return;
    }
    const allowed = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!allowed.includes(file.type)) {
      setFileError('Please select a JPG, JPEG, or PNG image.');
      e.target.value = '';
      setAttachmentName('');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError('Image size must be 5 MB or less.');
      e.target.value = '';
      setAttachmentName('');
      return;
    }
    setAttachmentName(file.name.slice(0, LIMITS.attachmentNameMax));
  };

  const resetForm = () => {
    setTitle('');
    setCategory('');
    setPriority('');
    setBuilding('');
    setRoom('');
    setDescription('');
    setAttachmentName('');
    setFileError('');
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (title.trim().length < LIMITS.titleMin) {
      setFormError('Enter an issue title with at least 3 characters.');
      return;
    }
    if (!category) {
      setFormError('Select an issue category.');
      return;
    }
    if (!priority) {
      setFormError('Select a priority level.');
      return;
    }
    if (!building) {
      setFormError('Select a building or block.');
      return;
    }
    if (description.trim().length < LIMITS.descriptionMin) {
      setFormError('Describe the problem in a bit more detail (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createCampusIssue({
        ownerId: profile.uid,
        studentName: profile.fullName,
        studentInitials: profile.initials,
        studentEnrollment: profile.enrollment,
        anonymous,
        showPhone,
        title: title.trim(),
        category,
        priority,
        building,
        room: room.trim(),
        description: description.trim(),
        attachmentName,
      });
      setSubmittedCode(created.issueCode);
      resetForm();
      await onCreated(created.issueCode);
      showToast(`Complaint ${created.issueCode} submitted successfully.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit complaint.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Report a campus issue
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Submit clear details so administrators can review and assign the right campus team.
        </p>
      </div>

      {submittedCode && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                Complaint <span className="font-mono-nums">{submittedCode}</span> submitted
              </p>
              <p className="text-xs text-emerald-800 dark:text-emerald-300/90 mt-0.5">
                Status is set to Pending. You can track live updates using this ID.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('track', submittedCode)}
            className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Track {submittedCode}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1.8fr_1fr] gap-6 items-start">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5"
        >
          <div>
            <label htmlFor="issue-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Issue Title
            </label>
            <input
              id="issue-title"
              type="text"
              maxLength={LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Example: Classroom fan not working"
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="issue-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                id="issue-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as IssueCategory)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                required
              >
                <option value="">Select category</option>
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="issue-priority" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Priority Level
              </label>
              <select
                id="issue-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as IssuePriority)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                required
              >
                <option value="">Select priority</option>
                {ISSUE_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="issue-building" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Building / Block
              </label>
              <select
                id="issue-building"
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                required
              >
                <option value="">Select building</option>
                {CAMPUS_BUILDINGS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="issue-room" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Room Number / Spot (optional)
              </label>
              <input
                id="issue-room"
                type="text"
                maxLength={LIMITS.roomMax}
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Example: Room 204"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="issue-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Description
              </label>
              <span className="font-mono-nums text-[11px] text-slate-400">
                {description.length}/{LIMITS.descriptionMax}
              </span>
            </div>
            <textarea
              id="issue-desc"
              rows={5}
              maxLength={LIMITS.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what happened and when you first noticed it..."
              className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 resize-y"
              required
            />
          </div>

          <div>
            <label htmlFor="issue-file" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Image Evidence Reference (optional)
            </label>
            <label
              htmlFor="issue-file"
              className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#3569e8] dark:hover:border-blue-500 transition-colors cursor-pointer bg-slate-50/70 dark:bg-slate-950/50"
            >
              <Upload className="w-5 h-5 text-slate-400" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {attachmentName ? attachmentName : 'Choose JPG, JPEG, or PNG (max 5 MB)'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Records the image filename for reference on your complaint.
              </span>
              <input
                id="issue-file"
                type="file"
                accept="image/jpeg,image/png,image/jpg"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {fileError && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{fileError}</p>}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Reporter Details & Privacy
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submitting as {anonymous ? 'Anonymous Student' : profile.fullName}
              {!anonymous && contact?.email ? ` · ${contact.email}` : ''}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  className="w-4 h-4 accent-[#3569e8]"
                />
                <span>Submit anonymously</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPhone}
                  onChange={(e) => setShowPhone(e.target.checked)}
                  className="w-4 h-4 accent-[#3569e8]"
                />
                <span>Allow admins to view phone number</span>
              </label>
            </div>
          </div>

          {formError && <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Clear Form
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>

        <aside className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3">
              Before you submit
            </h2>
            <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-4">
              <li>Use a clear title mentioning the exact problem.</li>
              <li>Pick the building and room number so staff can locate it quickly.</li>
              <li>Choose <strong>Critical</strong> only for active safety or utility hazards.</li>
              <li>You can edit your report anytime before it is marked Resolved.</li>
            </ul>
          </div>
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1.5">
              What happens next?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Your report receives a unique tracking ID (<span className="font-mono-nums">CC-XXXX</span>). Administrators review it, assign a team, and send status updates directly to your Notifications page.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
