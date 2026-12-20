import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  FolderKanban,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';
import { AppNotification, AppPage, CampusIssue, UserProfile } from '../types';
import { formatDateTime, formatShortDate } from '../lib/firebase';
import { seedSampleIssuesForUser } from '../lib/firestore';
import { PriorityText, StatusText } from '../components/ui/StatusText';
import { useToast } from '../components/ui/Toast';

interface StudentDashboardPageProps {
  profile: UserProfile;
  issues: CampusIssue[];
  notifications: AppNotification[];
  loading: boolean;
  onNavigate: (page: AppPage, issueCode?: string) => void;
  onRefresh: () => Promise<void>;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function StudentDashboardPage({
  profile,
  issues,
  notifications,
  loading,
  onNavigate,
  onRefresh,
}: StudentDashboardPageProps) {
  const { showToast } = useToast();
  const [seeding, setSeeding] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const firstName = profile.fullName.split(/\s+/)[0] || 'there';
  const totalCount = issues.length;
  const pendingCount = issues.filter((i) => i.status === 'Pending' || i.status === 'Under Review').length;
  const progressCount = issues.filter((i) => i.status === 'In Progress').length;
  const resolvedCount = issues.filter((i) => i.status === 'Resolved').length;

  const recentIssues = issues.slice(0, 5);
  const recentNotifications = notifications.slice(0, 4);

  const todayStr = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleSeedSamples = async () => {
    setSeeding(true);
    try {
      await seedSampleIssuesForUser(profile);
      await onRefresh();
      showToast('Sample campus issues added to your workspace.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load sample issues.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const kpis = [
    { label: 'Total Issues', value: totalCount, footer: 'All submitted complaints', Icon: FolderKanban, tint: 'bg-[#eaf0ff] dark:bg-blue-950/60 text-[#3569e8] dark:text-blue-400' },
    { label: 'Pending Review', value: pendingCount, footer: 'Awaiting administrator action', Icon: Clock, tint: 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400' },
    { label: 'In Progress', value: progressCount, footer: 'Currently being worked on', Icon: RefreshCw, tint: 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400' },
    { label: 'Resolved', value: resolvedCount, footer: 'Successfully closed reports', Icon: CheckCircle2, tint: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400' },
  ];

  return (
    <div className="space-y-7">
      {/* Welcome header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Overview of your campus reports and recent updates · {todayStr}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Report Issue</span>
        </button>
      </section>

      {/* KPI stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, footer, Icon, tint }) => (
          <div
            key={label}
            className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {label}
              </span>
              <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${tint}`}>
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <p className="font-mono-nums text-3xl font-bold text-slate-900 dark:text-slate-100 leading-none mb-2">
              {loading ? '—' : String(value).padStart(2, '0')}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{footer}</p>
          </div>
        ))}
      </section>

      {/* Main grid */}
      <section className="grid grid-cols-1 xl:grid-cols-[1.75fr_1fr] gap-6 items-start">
        {/* Recent issues table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Recent Issues
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('my-issues')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3569e8] dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-10 bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse" />
              ))}
            </div>
          ) : recentIssues.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                No issues reported yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 max-w-sm mx-auto">
                Submit your first campus maintenance or facility complaint, or add sample issues to explore the dashboard.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('report')}
                  className="px-4 py-2 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Report an Issue
                </button>
                <button
                  type="button"
                  onClick={() => void handleSeedSamples()}
                  disabled={seeding}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {seeding ? 'Adding samples...' : 'Add Sample Issues'}
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="px-6 py-3">Issue ID</th>
                    <th className="px-4 py-3">Issue</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-6 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentIssues.map((issue) => (
                    <tr
                      key={issue.id}
                      onClick={() => onNavigate('track', issue.issueCode)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-3.5 font-mono-nums text-xs font-semibold text-[#3569e8] dark:text-blue-400 whitespace-nowrap">
                        {issue.issueCode}
                      </td>
                      <td className="px-4 py-3.5 min-w-[200px]">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[260px]">
                          {issue.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
                          {issue.category} · {issue.location}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <PriorityText priority={issue.priority} />
                      </td>
                      <td className="px-4 py-3.5 font-mono-nums text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatShortDate(issue.createdAt)}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <StatusText status={issue.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Activity feed */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Recent Activity
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-semibold text-[#3569e8] dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 px-6">
              {recentNotifications.length === 0 ? (
                <p className="py-8 text-xs text-slate-500 dark:text-slate-400 text-center">
                  Updates about your complaints will appear here.
                </p>
              ) : (
                recentNotifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      item.issueCode ? onNavigate('track', item.issueCode) : onNavigate('notifications')
                    }
                    className="w-full text-left py-3.5 hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {item.message}
                    </p>
                    <p className="text-[11px] font-mono-nums text-slate-400 dark:text-slate-500 mt-1">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Support card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center gap-2.5 mb-2.5">
              <HelpCircle className="w-4 h-4 text-[#3569e8]" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Need Help?
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              For urgent safety or facility hazards, submit a Critical priority issue and contact the campus maintenance desk directly.
            </p>
            <button
              type="button"
              onClick={() => setSupportOpen((v) => !v)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {supportOpen ? 'Hide Support Details' : 'Contact Support'}
            </button>
            {supportOpen && (
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                <p>Office: Administrative Block, Ground Floor</p>
                <p>Hours: Mon–Sat, 9:00 AM – 5:30 PM</p>
                <p>Emergency: Notify the hostel warden or security gate immediately.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
