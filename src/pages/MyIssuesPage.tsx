import React, { useMemo, useState } from 'react';
import { Eye, FilePlus2, Pencil, Search, Trash2, X } from 'lucide-react';
import {
  AppPage,
  CAMPUS_BUILDINGS,
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  IssueCategory,
  IssuePriority,
  IssueStatus,
  LIMITS,
  CampusIssue,
} from '../types';
import { deleteCampusIssue, updateIssueByStudent } from '../lib/firestore';
import { formatDateTime, formatShortDate } from '../lib/firebase';
import { PriorityText, StatusText } from '../components/ui/StatusText';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { useToast } from '../components/ui/Toast';

interface MyIssuesPageProps {
  issues: CampusIssue[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onNavigate: (page: AppPage, issueCode?: string) => void;
}

export function MyIssuesPage({ issues, loading, onRefresh, onNavigate }: MyIssuesPageProps) {
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | IssueStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | IssuePriority>('All');

  const [viewing, setViewing] = useState<CampusIssue | null>(null);
  const [editing, setEditing] = useState<CampusIssue | null>(null);
  const [deleting, setDeleting] = useState<CampusIssue | null>(null);
  const [busy, setBusy] = useState(false);

  // Edit fields
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<IssueCategory>('Other');
  const [editPriority, setEditPriority] = useState<IssuePriority>('Medium');
  const [editBuilding, setEditBuilding] = useState('');
  const [editRoom, setEditRoom] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editAnon, setEditAnon] = useState(false);

  const openEdit = (issue: CampusIssue) => {
    setEditing(issue);
    setEditTitle(issue.title);
    setEditCategory(issue.category);
    setEditPriority(issue.priority);
    setEditBuilding(issue.building);
    setEditRoom(issue.room);
    setEditDesc(issue.description);
    setEditAnon(issue.anonymous);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await updateIssueByStudent(editing.id, {
        title: editTitle.trim(),
        category: editCategory,
        priority: editPriority,
        building: editBuilding,
        room: editRoom.trim(),
        description: editDesc.trim(),
        attachmentName: editing.attachmentName,
        anonymous: editAnon,
        showPhone: editing.showPhone,
      });
      await onRefresh();
      setEditing(null);
      showToast(`${editing.issueCode} updated.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update issue.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteCampusIssue(deleting.id);
      await onRefresh();
      setDeleting(null);
      showToast(`${deleting.issueCode} deleted.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete issue.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return issues.filter((issue) => {
      const matchSearch =
        !q ||
        issue.issueCode.toLowerCase().includes(q) ||
        issue.title.toLowerCase().includes(q) ||
        issue.location.toLowerCase().includes(q) ||
        issue.category.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'All' || issue.status === statusFilter;
      const matchPriority = priorityFilter === 'All' || issue.priority === priorityFilter;
      return matchSearch && matchStatus && matchPriority;
    });
  }, [issues, search, statusFilter, priorityFilter]);

  const counts = {
    total: issues.length,
    pending: issues.filter((i) => i.status === 'Pending' || i.status === 'Under Review').length,
    progress: issues.filter((i) => i.status === 'In Progress').length,
    resolved: issues.filter((i) => i.status === 'Resolved').length,
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            My Reported Issues
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            <span className="font-mono-nums">{counts.total}</span> total ·{' '}
            <span className="font-mono-nums">{counts.pending}</span> pending ·{' '}
            <span className="font-mono-nums">{counts.progress}</span> in progress ·{' '}
            <span className="font-mono-nums">{counts.resolved}</span> resolved
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>New Issue</span>
        </button>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70 w-fit">
            {(['All', ...ISSUE_STATUSES] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, title, or location..."
                className="w-full sm:w-64 h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'All' | IssuePriority)}
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="All">All priorities</option>
              {ISSUE_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
              No matching issues found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              {issues.length === 0
                ? 'You have not submitted any campus complaints yet.'
                : 'Try adjusting your search or filter selections.'}
            </p>
            {issues.length === 0 && (
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="px-4 py-2 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-xs font-semibold cursor-pointer"
              >
                Report an Issue
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="px-6 py-3">Issue ID</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-3.5 font-mono-nums text-xs font-semibold text-[#3569e8] dark:text-blue-400 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onNavigate('track', issue.issueCode)}
                        className="hover:underline cursor-pointer"
                      >
                        {issue.issueCode}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 min-w-[200px]">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[240px]">
                        {issue.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {issue.category}
                        {issue.anonymous ? ' · Anonymous' : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {issue.location}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <PriorityText priority={issue.priority} />
                    </td>
                    <td className="px-4 py-3.5 font-mono-nums text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatShortDate(issue.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusText status={issue.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewing(issue)}
                          title="View details"
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {issue.status !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={() => openEdit(issue)}
                            title="Edit issue"
                            className="p-1.5 rounded-md text-slate-500 hover:text-[#3569e8] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {issue.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => setDeleting(issue)}
                            title="Delete pending issue"
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          Showing <span className="font-mono-nums font-medium">{filtered.length}</span> of{' '}
          <span className="font-mono-nums font-medium">{issues.length}</span> complaints
        </div>
      </section>

      {/* View Modal */}
      {viewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          onClick={() => setViewing(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <p className="font-mono-nums text-xs font-semibold text-[#3569e8] dark:text-blue-400">
                  {viewing.issueCode}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {viewing.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Status</span>
                <StatusText status={viewing.status} />
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Priority</span>
                <PriorityText priority={viewing.priority} />
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Category</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{viewing.category}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Location</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{viewing.location}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Submitted</span>
                <span className="font-mono-nums text-slate-900 dark:text-slate-100">{formatDateTime(viewing.createdAt)}</span>
              </div>
              {viewing.assignedTo && (
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Assigned To</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">{viewing.assignedTo}</span>
                </div>
              )}
              {viewing.attachmentName && (
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Attachment</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[260px]">{viewing.attachmentName}</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1.5">Description</h4>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {viewing.description}
              </p>
            </div>

            {viewing.adminNote && (
              <div className="mt-4 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1">
                  Administrator Note
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {viewing.adminNote}
                </p>
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  const code = viewing.issueCode;
                  setViewing(null);
                  onNavigate('track', code);
                }}
                className="px-4 py-2 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-xs font-semibold cursor-pointer"
              >
                Track Timeline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          onClick={() => !busy && setEditing(null)}
        >
          <form
            onSubmit={(e) => void handleSaveEdit(e)}
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Edit {editing.issueCode}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Title
              </label>
              <input
                type="text"
                maxLength={LIMITS.titleMax}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as IssueCategory)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {ISSUE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Priority
                </label>
                <select
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value as IssuePriority)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {ISSUE_PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Building
                </label>
                <select
                  value={editBuilding}
                  onChange={(e) => setEditBuilding(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {CAMPUS_BUILDINGS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Room
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.roomMax}
                  value={editRoom}
                  onChange={(e) => setEditRoom(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Description
              </label>
              <textarea
                rows={4}
                maxLength={LIMITS.descriptionMax}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                required
                className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={editAnon}
                onChange={(e) => setEditAnon(e.target.checked)}
                className="w-4 h-4 accent-[#3569e8]"
              />
              <span>Submit anonymously</span>
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                disabled={busy}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        title={`Delete ${deleting?.issueCode || 'issue'}?`}
        description="This permanently removes your pending complaint from Campus Care. Resolved or in-progress complaints cannot be deleted by students."
        confirmLabel="Delete Issue"
        destructive
        busy={busy}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
