import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FolderKanban,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AdminRequest,
  AdminTab,
  CampusIssue,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  IssueEvent,
  IssuePriority,
  IssueStatus,
  LIMITS,
  UserPrivateContact,
  UserProfile,
} from '../types';
import {
  deleteCampusIssue,
  fetchIssueEvents,
  fetchUserContact,
  listAdminRequests,
  listAllIssuesAdmin,
  listAllUsersAdmin,
  reviewAdminRequest,
  seedSampleIssuesForUser,
  updateIssueByAdmin,
  updateUserStatusByAdmin,
} from '../lib/firestore';
import { formatDateTime, formatShortDate } from '../lib/firebase';
import { PriorityText, StatusText } from '../components/ui/StatusText';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { useToast } from '../components/ui/Toast';

interface AdminDashboardPageProps {
  profile: UserProfile;
  onDataChanged: () => Promise<void>;
}

const STATUS_COLORS: Record<IssueStatus, string> = {
  Pending: '#d97706',
  'Under Review': '#0284c7',
  'In Progress': '#3569e8',
  Resolved: '#16a34a',
};

export function AdminDashboardPage({ profile, onDataChanged }: AdminDashboardPageProps) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [issues, setIssues] = useState<CampusIssue[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [requests, setRequests] = useState<AdminRequest[]>([]);

  // Filters for Issues tab
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | IssueStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | IssuePriority>('All');
  const [userSearch, setUserSearch] = useState('');

  // Issue review modal state
  const [reviewing, setReviewing] = useState<CampusIssue | null>(null);
  const [reviewContact, setReviewContact] = useState<UserPrivateContact | null>(null);
  const [reviewEvents, setReviewEvents] = useState<IssueEvent[]>([]);
  const [reviewStatus, setReviewStatus] = useState<IssueStatus>('Pending');
  const [reviewPriority, setReviewPriority] = useState<IssuePriority>('Medium');
  const [reviewAssigned, setReviewAssigned] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [busy, setBusy] = useState(false);

  const [deleting, setDeleting] = useState<CampusIssue | null>(null);
  const [requestNotes, setRequestNotes] = useState<Record<string, string>>({});
  const [seeding, setSeeding] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [allIssues, allUsers, allRequests] = await Promise.all([
        listAllIssuesAdmin(),
        listAllUsersAdmin(),
        listAdminRequests(),
      ]);
      setIssues(allIssues);
      setUsers(allUsers);
      setRequests(allRequests);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin console data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openIssueReview = async (issue: CampusIssue) => {
    setReviewing(issue);
    setReviewStatus(issue.status);
    setReviewPriority(issue.priority);
    setReviewAssigned(issue.assignedTo);
    setReviewNote(issue.adminNote);
    setReviewContact(null);
    setReviewEvents([]);

    try {
      const [events, contact] = await Promise.all([
        fetchIssueEvents(issue.id).catch(() => []),
        !issue.anonymous ? fetchUserContact(issue.ownerId).catch(() => null) : Promise.resolve(null),
      ]);
      setReviewEvents(events);
      setReviewContact(contact);
    } catch {
      // Leave defaults
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewing) return;
    setBusy(true);
    try {
      await updateIssueByAdmin(reviewing, profile, {
        status: reviewStatus,
        priority: reviewPriority,
        assignedTo: reviewAssigned.trim(),
        adminNote: reviewNote.trim(),
      });
      await Promise.all([loadAll(), onDataChanged()]);
      setReviewing(null);
      showToast(`${reviewing.issueCode} updated to ${reviewStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save review.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteIssue = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteCampusIssue(deleting.id);
      await Promise.all([loadAll(), onDataChanged()]);
      setDeleting(null);
      showToast(`${deleting.issueCode} deleted.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete issue.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleUserStatus = async (user: UserProfile) => {
    if (user.uid === profile.uid) {
      showToast('You cannot suspend your own account.', 'error');
      return;
    }
    const nextStatus = user.status === 'Suspended' ? 'Active' : 'Suspended';
    try {
      await updateUserStatusByAdmin(user.uid, nextStatus);
      await loadAll();
      showToast(`${user.fullName} set to ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update user status.', 'error');
    }
  };

  const handleReviewRequest = async (req: AdminRequest, decision: 'Approved' | 'Rejected') => {
    setBusy(true);
    try {
      await reviewAdminRequest(req, decision, requestNotes[req.uid] || '');
      await loadAll();
      showToast(`Request for ${req.fullName} ${decision.toLowerCase()}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to review request.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedSamples = async () => {
    setSeeding(true);
    try {
      await seedSampleIssuesForUser(profile);
      await Promise.all([loadAll(), onDataChanged()]);
      showToast('Sample campus issues created.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to seed sample issues.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  // Derived metrics & charts
  const stats = useMemo(() => {
    const pending = issues.filter((i) => i.status === 'Pending' || i.status === 'Under Review').length;
    const inProgress = issues.filter((i) => i.status === 'In Progress').length;
    const resolved = issues.filter((i) => i.status === 'Resolved').length;
    const critical = issues.filter((i) => i.priority === 'Critical' && i.status !== 'Resolved').length;
    return { total: issues.length, pending, inProgress, resolved, critical };
  }, [issues]);

  const categoryChartData = useMemo(() => {
    const counts = new Map<string, number>();
    issues.forEach((i) => counts.set(i.category, (counts.get(i.category) || 0) + 1));
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [issues]);

  const statusChartData = useMemo(() => {
    return ISSUE_STATUSES.map((status) => ({
      name: status,
      value: issues.filter((i) => i.status === status).length,
      color: STATUS_COLORS[status],
    })).filter((item) => item.value > 0);
  }, [issues]);

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return issues.filter((i) => {
      const mSearch =
        !q ||
        i.issueCode.toLowerCase().includes(q) ||
        i.title.toLowerCase().includes(q) ||
        i.location.toLowerCase().includes(q) ||
        i.studentName.toLowerCase().includes(q);
      const mStatus = statusFilter === 'All' || i.status === statusFilter;
      const mPriority = priorityFilter === 'All' || i.priority === priorityFilter;
      return mSearch && mStatus && mPriority;
    });
  }, [issues, search, statusFilter, priorityFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.enrollment.toLowerCase().includes(q) ||
        u.course.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const urgentIssues = useMemo(
    () =>
      issues
        .filter((i) => (i.priority === 'Critical' || i.priority === 'High') && i.status !== 'Resolved')
        .slice(0, 5),
    [issues]
  );

  const pendingRequestCount = requests.filter((r) => r.status === 'Pending').length;

  return (
    <div className="space-y-6">
      {/* Header + Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Admin Console
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Review complaints, assign campus teams, manage accounts, and approve staff access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Segmented navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'issues', label: `All Issues (${issues.length})` },
            { id: 'users', label: `Users (${users.length})` },
            { id: 'requests', label: `Admin Requests (${pendingRequestCount})` },
          ] as Array<{ id: AdminTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === item.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Complaints</span>
                <FolderKanban className="w-4 h-4 text-[#3569e8]" />
              </div>
              <p className="font-mono-nums text-3xl font-bold text-slate-900 dark:text-slate-100">
                {stats.total}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Across all buildings</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending Review</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <p className="font-mono-nums text-3xl font-bold text-slate-900 dark:text-slate-100">
                {stats.pending}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Awaiting assignment</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">In Progress</span>
                <RefreshCw className="w-4 h-4 text-sky-600" />
              </div>
              <p className="font-mono-nums text-3xl font-bold text-slate-900 dark:text-slate-100">
                {stats.inProgress}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Active resolution</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Critical</span>
                <AlertTriangle className="w-4 h-4 text-red-600" />
              </div>
              <p className="font-mono-nums text-3xl font-bold text-slate-900 dark:text-slate-100">
                {stats.critical}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {stats.resolved} resolved total
              </p>
            </div>
          </div>

          {issues.length === 0 && !loading ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-10 text-center">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
                No complaints in the system yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                Load five realistic sample complaints to preview charts and test the admin review workflow.
              </p>
              <button
                type="button"
                onClick={() => void handleSeedSamples()}
                disabled={seeding}
                className="px-4 py-2 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {seeding ? 'Loading samples...' : 'Load Sample Campus Issues'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
                  Complaints by Category
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#3569e8" radius={[6, 6, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
                  Status Distribution
                </h2>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {statusChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                  {statusChartData.map((entry) => (
                    <div key={entry.name} className="flex items-center justify-between gap-2 px-2 py-1">
                      <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: entry.color }}
                        />
                        {entry.name}
                      </span>
                      <span className="font-mono-nums font-semibold text-slate-900 dark:text-slate-100">
                        {entry.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Urgent watchlist */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                High & Critical Priority Queue
              </h2>
              <button
                type="button"
                onClick={() => setTab('issues')}
                className="text-xs font-semibold text-[#3569e8] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Manage all issues
              </button>
            </div>
            {urgentIssues.length === 0 ? (
              <p className="px-6 py-8 text-xs text-center text-slate-500 dark:text-slate-400">
                No unresolved high or critical issues right now.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {urgentIssues.map((issue) => (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => void openIssueReview(issue)}
                    className="w-full px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        <span className="font-mono-nums text-[#3569e8] dark:text-blue-400 mr-2">
                          {issue.issueCode}
                        </span>
                        {issue.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {issue.location} · {issue.studentName} · {formatShortDate(issue.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <PriorityText priority={issue.priority} />
                      <StatusText status={issue.status} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ALL ISSUES TAB */}
      {tab === 'issues' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, student, title, or location..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | IssueStatus)}
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                <option value="All">All statuses</option>
                {ISSUE_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'All' | IssuePriority)}
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                <option value="All">All priorities</option>
                {ISSUE_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="px-6 py-3">Issue ID</th>
                  <th className="px-4 py-3">Issue</th>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredIssues.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                      No issues match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredIssues.map((issue) => (
                    <tr key={issue.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-6 py-3.5 font-mono-nums text-xs font-semibold text-[#3569e8] dark:text-blue-400 whitespace-nowrap">
                        {issue.issueCode}
                      </td>
                      <td className="px-4 py-3.5 min-w-[200px]">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[240px]">
                          {issue.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[240px]">
                          {issue.category} · {issue.location}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {issue.anonymous ? 'Anonymous' : issue.studentName}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <PriorityText priority={issue.priority} />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusText status={issue.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {issue.assignedTo || 'Unassigned'}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void openIssueReview(issue)}
                            className="px-3 py-1.5 rounded-md bg-[#3569e8] hover:bg-[#2455cc] text-white text-xs font-semibold cursor-pointer"
                          >
                            Review
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(issue)}
                            title="Delete complaint"
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USERS TAB */}
      {tab === 'users' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#3569e8]" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Registered Accounts</h2>
            </div>
            <div className="relative w-full max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, ID, course..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="px-6 py-3">User</th>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Course / Year</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-[#e2eaff] dark:bg-blue-950 text-[#315ec7] dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0">
                          {u.initials}
                        </span>
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {u.fullName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono-nums text-xs text-slate-600 dark:text-slate-300">
                      {u.enrollment || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {u.course || '—'} {u.year ? `· ${u.year}` : ''}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold capitalize text-slate-800 dark:text-slate-200">
                      {u.role}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={u.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {u.uid === profile.uid ? (
                        <span className="text-[11px] text-slate-400">You</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleToggleUserStatus(u)}
                          className="text-xs font-semibold text-[#3569e8] dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          {u.status === 'Suspended' ? 'Reactivate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADMIN REQUESTS TAB */}
      {tab === 'requests' && (
        <div className="space-y-4">
          {requests.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-12 text-center">
              <ShieldCheck className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                No admin access requests
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                When faculty or staff request admin privileges, their applications appear here.
              </p>
            </div>
          ) : (
            requests.map((req) => (
              <div
                key={req.uid}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {req.fullName}{' '}
                      <span className="font-mono-nums text-xs font-normal text-slate-500 dark:text-slate-400">
                        · {req.staffId}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {req.designation} · {req.department} · Submitted {formatDateTime(req.createdAt)}
                    </p>
                  </div>
                  <StatusText status={req.status} />
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {req.reason}
                </p>

                {req.status === 'Pending' && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      maxLength={LIMITS.requestNoteMax}
                      value={requestNotes[req.uid] || ''}
                      onChange={(e) =>
                        setRequestNotes({ ...requestNotes, [req.uid]: e.target.value })
                      }
                      placeholder="Optional reviewer note..."
                      className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReviewRequest(req, 'Rejected')}
                        className="px-4 py-2 rounded-lg border border-red-200 dark:border-red-900 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer disabled:opacity-60"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReviewRequest(req, 'Approved')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ISSUE REVIEW MODAL */}
      {reviewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          onClick={() => !busy && setReviewing(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-h-[92vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-nums text-xs font-semibold text-[#3569e8] dark:text-blue-400">
                  {reviewing.issueCode}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {reviewing.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {reviewing.category} · {reviewing.location} · Submitted {formatDateTime(reviewing.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewing(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1.5">
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {reviewing.description}
              </p>
              <div className="pt-2 mt-2 border-t border-slate-200/70 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                Reporter:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {reviewing.anonymous ? 'Anonymous Student' : reviewing.studentName}
                </strong>
                {!reviewing.anonymous && reviewing.studentEnrollment
                  ? ` (${reviewing.studentEnrollment})`
                  : ''}
                {!reviewing.anonymous && reviewContact?.email ? ` · ${reviewContact.email}` : ''}
                {!reviewing.anonymous && reviewing.showPhone && reviewContact?.phone
                  ? ` · ${reviewContact.phone}`
                  : ''}
              </div>
            </div>

            <form onSubmit={(e) => void handleSaveReview(e)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={reviewStatus}
                    onChange={(e) => setReviewStatus(e.target.value as IssueStatus)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    {ISSUE_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={reviewPriority}
                    onChange={(e) => setReviewPriority(e.target.value as IssuePriority)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    {ISSUE_PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assigned Team / Staff
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.assignedToMax}
                    value={reviewAssigned}
                    onChange={(e) => setReviewAssigned(e.target.value)}
                    placeholder="e.g. Electrical Team"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Administrator Note (sent to student)
                </label>
                <textarea
                  rows={3}
                  maxLength={LIMITS.adminNoteMax}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Share inspection notes, expected timeline, or resolution summary..."
                  className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setReviewing(null)}
                  disabled={busy}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Saving...' : 'Save Update'}
                </button>
              </div>
            </form>

            {reviewEvents.length > 0 && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Timeline History
                </h4>
                {reviewEvents.map((ev) => (
                  <div key={ev.id} className="flex justify-between gap-4 text-xs">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {ev.status}
                      </span>{' '}
                      <span className="text-slate-500">by {ev.actorName}</span>
                      <p className="text-slate-600 dark:text-slate-400">{ev.note}</p>
                    </div>
                    <span className="font-mono-nums text-[11px] text-slate-400 shrink-0">
                      {formatDateTime(ev.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        title={`Delete ${deleting?.issueCode || 'complaint'}?`}
        description="This permanently removes this complaint from Campus Care. Students will no longer see it."
        confirmLabel="Delete"
        destructive
        busy={busy}
        onConfirm={() => void handleDeleteIssue()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
