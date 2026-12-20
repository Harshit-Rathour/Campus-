import React, { useEffect, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { AppPage, CampusIssue, ISSUE_STATUSES, IssueEvent } from '../types';
import { fetchIssueEvents } from '../lib/firestore';
import { formatDateTime, formatShortDate } from '../lib/firebase';
import { PriorityText, StatusText } from '../components/ui/StatusText';

interface TrackIssuePageProps {
  issues: CampusIssue[];
  initialIssueCode?: string;
  onNavigate: (page: AppPage) => void;
}

const STEP_LABELS = [
  { status: 'Pending', title: 'Submitted', desc: 'Your complaint has been received.' },
  { status: 'Under Review', title: 'Under Review', desc: 'Administrator is reviewing the issue.' },
  { status: 'In Progress', title: 'In Progress', desc: 'Campus team is resolving the issue.' },
  { status: 'Resolved', title: 'Resolved', desc: 'The issue has been completed and closed.' },
] as const;

export function TrackIssuePage({ issues, initialIssueCode, onNavigate }: TrackIssuePageProps) {
  const [queryId, setQueryId] = useState(initialIssueCode || '');
  const [selected, setSelected] = useState<CampusIssue | null>(null);
  const [events, setEvents] = useState<IssueEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [error, setError] = useState('');

  const findAndSelect = (rawId: string) => {
    const clean = rawId.trim().toLowerCase();
    if (!clean) {
      setError('Enter an issue ID such as CC-1001.');
      setSelected(null);
      return;
    }
    const found = issues.find((item) => item.issueCode.toLowerCase() === clean);
    if (!found) {
      setError(`No complaint found with ID "${rawId.trim()}" in your account.`);
      setSelected(null);
      return;
    }
    setError('');
    setSelected(found);
  };

  useEffect(() => {
    if (initialIssueCode && issues.length > 0) {
      setQueryId(initialIssueCode);
      const found = issues.find(
        (item) => item.issueCode.toLowerCase() === initialIssueCode.toLowerCase()
      );
      if (found) {
        setSelected(found);
        setError('');
      }
    }
  }, [initialIssueCode, issues]);

  useEffect(() => {
    if (!selected) {
      setEvents([]);
      return;
    }
    let active = true;
    setEventsLoading(true);
    fetchIssueEvents(selected.id)
      .then((list) => {
        if (active) setEvents(list);
      })
      .catch(() => {
        if (active) setEvents([]);
      })
      .finally(() => {
        if (active) setEventsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selected]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    findAndSelect(queryId);
  };

  const activeStepIndex = selected ? ISSUE_STATUSES.indexOf(selected.status) : -1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Track Your Issue
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Enter your complaint ID to inspect live status progress and timeline updates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('my-issues')}
          className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
        >
          View All Issues
        </button>
      </div>

      {/* Search panel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder="Enter issue ID (e.g. CC-1001)"
              className="w-full h-11 pl-10 pr-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-nums text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-6 rounded-lg bg-[#3569e8] hover:bg-[#2455cc] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Track Issue
          </button>
        </form>
        {error && <p className="text-xs text-red-600 dark:text-red-400 mt-3">{error}</p>}
      </div>

      {/* Selected result */}
      {selected && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <p className="font-mono-nums text-xs font-semibold text-[#3569e8] dark:text-blue-400">
                {selected.issueCode}
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {selected.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {selected.category} · {selected.location} · Submitted {formatShortDate(selected.createdAt)}
              </p>
            </div>
            <StatusText status={selected.status} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <span className="block text-slate-500 dark:text-slate-400 mb-1">Priority</span>
              <PriorityText priority={selected.priority} />
            </div>
            <div>
              <span className="block text-slate-500 dark:text-slate-400 mb-1">Assigned Team</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {selected.assignedTo || 'Unassigned'}
              </span>
            </div>
            <div>
              <span className="block text-slate-500 dark:text-slate-400 mb-1">Last Updated</span>
              <span className="font-mono-nums font-medium text-slate-900 dark:text-slate-100">
                {formatDateTime(selected.updatedAt)}
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1.5">
              Description
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {selected.description}
            </p>
          </div>

          {selected.adminNote && (
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1">
                Latest Administrator Note
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {selected.adminNote}
              </p>
            </div>
          )}

          {/* Progress timeline */}
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-4">
              Progress Timeline
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {STEP_LABELS.map((step, idx) => {
                const completed = idx <= activeStepIndex;
                const current = idx === activeStepIndex;
                return (
                  <div key={step.status} className="flex sm:flex-col items-start gap-3">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono-nums font-bold shrink-0 border ${
                        completed
                          ? 'bg-[#3569e8] border-[#3569e8] text-white'
                          : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-400'
                      }`}
                    >
                      {completed && !current ? <Check className="w-4 h-4" /> : idx + 1}
                    </span>
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          completed
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Audit events */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-3">
              Update History
            </h3>
            {eventsLoading ? (
              <div className="h-12 bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse" />
            ) : events.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No additional history entries recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {events.map((ev) => (
                  <div key={ev.id} className="flex items-start justify-between gap-4 text-xs pb-3 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {ev.status} · {ev.actorName} ({ev.actorRole})
                      </p>
                      <p className="text-slate-600 dark:text-slate-400 mt-0.5">{ev.note}</p>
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

      {/* Quick select recent issues */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Quick Track Recent Issues
          </h2>
        </div>
        {issues.length === 0 ? (
          <p className="px-6 py-10 text-xs text-center text-slate-500 dark:text-slate-400">
            You do not have any submitted issues yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {issues.slice(0, 6).map((issue) => (
              <button
                key={issue.id}
                type="button"
                onClick={() => {
                  setQueryId(issue.issueCode);
                  setSelected(issue);
                  setError('');
                }}
                className="w-full px-6 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    <span className="font-mono-nums text-[#3569e8] dark:text-blue-400 mr-2">
                      {issue.issueCode}
                    </span>
                    {issue.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {issue.location} · {formatShortDate(issue.createdAt)}
                  </p>
                </div>
                <StatusText status={issue.status} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
