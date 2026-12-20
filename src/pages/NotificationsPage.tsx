import { useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { AppNotification, AppPage } from '../types';
import {
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
} from '../lib/firestore';
import { formatDateTime } from '../lib/firebase';
import { useToast } from '../components/ui/Toast';

interface NotificationsPageProps {
  notifications: AppNotification[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onNavigate: (page: AppPage, issueCode?: string) => void;
}

export function NotificationsPage({
  notifications,
  loading,
  onRefresh,
  onNavigate,
}: NotificationsPageProps) {
  const { showToast } = useToast();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [busy, setBusy] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const handleMarkRead = async (item: AppNotification) => {
    if (!item.read) {
      await markNotificationRead(item.id);
      await onRefresh();
    }
    if (item.issueCode) {
      onNavigate('track', item.issueCode);
    }
  };

  const handleMarkAll = async () => {
    setBusy(true);
    try {
      await markAllNotificationsRead(notifications);
      await onRefresh();
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update notifications.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNotification(id);
      await onRefresh();
      showToast('Notification removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to remove notification.', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Notifications
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            <span className="font-mono-nums">{unreadCount}</span> unread update{unreadCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                filter === 'unread'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Unread
            </button>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void handleMarkAll()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark all read</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Bell className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {filter === 'unread' ? 'You are all caught up' : 'No notifications yet'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Status changes and administrator responses will show up here.
            </p>
          </div>
        ) : (
          visible.map((item) => (
            <div
              key={item.id}
              className={`px-6 py-4 flex items-start justify-between gap-4 transition-colors ${
                item.read ? '' : 'bg-blue-50/40 dark:bg-blue-950/20'
              }`}
            >
              <button
                type="button"
                onClick={() => void handleMarkRead(item)}
                className="flex-1 text-left cursor-pointer min-w-0"
              >
                <div className="flex items-center gap-2">
                  <p className={`text-sm ${item.read ? 'font-medium text-slate-800 dark:text-slate-200' : 'font-bold text-slate-900 dark:text-white'}`}>
                    {item.title}
                  </p>
                  {!item.read && (
                    <span className="text-[11px] font-semibold text-[#3569e8] dark:text-blue-400">
                      New
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {item.message}
                </p>
                <p className="text-[11px] font-mono-nums text-slate-400 mt-1.5">
                  {formatDateTime(item.createdAt)}
                  {item.issueCode ? ` · ${item.issueCode}` : ''}
                </p>
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(item.id)}
                title="Delete notification"
                className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
