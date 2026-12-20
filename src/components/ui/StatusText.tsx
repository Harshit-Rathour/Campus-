import { CheckCircle2, Clock, Eye, RefreshCw, AlertTriangle } from 'lucide-react';
import { AdminRequestStatus, IssuePriority, IssueStatus, UserStatus } from '../../types';

export function StatusText({ status }: { status: IssueStatus | AdminRequestStatus | UserStatus }) {
  const map: Record<string, { color: string; Icon: typeof Clock }> = {
    Pending: { color: 'text-amber-700 dark:text-amber-400', Icon: Clock },
    'Under Review': { color: 'text-sky-700 dark:text-sky-400', Icon: Eye },
    'In Progress': { color: 'text-[#3569e8] dark:text-blue-400', Icon: RefreshCw },
    Resolved: { color: 'text-emerald-700 dark:text-emerald-400', Icon: CheckCircle2 },
    Approved: { color: 'text-emerald-700 dark:text-emerald-400', Icon: CheckCircle2 },
    Active: { color: 'text-emerald-700 dark:text-emerald-400', Icon: CheckCircle2 },
    Rejected: { color: 'text-red-700 dark:text-red-400', Icon: AlertTriangle },
    Suspended: { color: 'text-red-700 dark:text-red-400', Icon: AlertTriangle },
  };
  const cfg = map[status] || map.Pending;
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${cfg.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function PriorityText({ priority }: { priority: IssuePriority }) {
  const colorMap: Record<IssuePriority, string> = {
    Low: 'text-slate-600 dark:text-slate-400',
    Medium: 'text-amber-700 dark:text-amber-400',
    High: 'text-orange-700 dark:text-orange-400',
    Critical: 'text-red-700 dark:text-red-400',
  };
  return (
    <span className={`text-xs font-semibold whitespace-nowrap ${colorMap[priority]}`}>
      {priority}
    </span>
  );
}
