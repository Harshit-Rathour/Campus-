import { useCallback, useEffect, useState } from 'react';
import { AppNotification, AppPage, CampusIssue } from './types';
import { listStudentIssues, listUserNotifications } from './lib/firestore';
import { AuthProvider, useAuth } from './components/AuthProvider';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ui/Toast';
import { Layout } from './components/Layout';
import { AuthPage } from './pages/AuthPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { StudentRegistrationPage } from './pages/StudentRegistrationPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { ReportIssuePage } from './pages/ReportIssuePage';
import { MyIssuesPage } from './pages/MyIssuesPage';
import { TrackIssuePage } from './pages/TrackIssuePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminRequestPage } from './pages/AdminRequestPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const PAGE_META: Record<AppPage, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Overview of your campus reports' },
  report: { title: 'Report Issue', subtitle: 'Submit a new campus complaint' },
  'my-issues': { title: 'My Issues', subtitle: 'Manage and monitor your reported complaints' },
  track: { title: 'Track Issue', subtitle: 'Check the progress of your complaints' },
  notifications: { title: 'Notifications', subtitle: 'Updates and administrator alerts' },
  profile: { title: 'My Profile', subtitle: 'Personal and academic information' },
  settings: { title: 'Settings', subtitle: 'Notifications, appearance, and privacy' },
  'admin-request': { title: 'Admin Access', subtitle: 'Apply for administrator privileges' },
  admin: { title: 'Admin Console', subtitle: 'Manage complaints, users, and access requests' },
};

function AppContent() {
  const {
    authReady,
    firebaseUser,
    profile,
    contact,
    settings,
    isAdmin,
    needsOnboarding,
    needsEmailVerification,
    preferredPortal,
    setPreferredPortal,
    signOut,
    refreshUserData,
  } = useAuth();

  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [trackCode, setTrackCode] = useState<string | undefined>(undefined);
  const [issues, setIssues] = useState<CampusIssue[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Route admins to Admin Console once after signing in via the Admin Portal
  useEffect(() => {
    if (profile && isAdmin && preferredPortal === 'admin') {
      setActivePage('admin');
      setPreferredPortal('student');
    } else if (profile && !isAdmin && activePage === 'admin') {
      setActivePage('dashboard');
    }
  }, [profile, isAdmin, preferredPortal, activePage, setPreferredPortal]);

  const loadWorkspaceData = useCallback(async () => {
    if (!profile) {
      setIssues([]);
      setNotifications([]);
      return;
    }
    setDataLoading(true);
    try {
      const [userIssues, userNotifs] = await Promise.all([
        listStudentIssues(profile.uid),
        listUserNotifications(profile.uid),
      ]);
      setIssues(userIssues);
      setNotifications(userNotifs);
    } finally {
      setDataLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const handleNavigate = (page: AppPage, issueCode?: string) => {
    if (issueCode !== undefined) {
      setTrackCode(issueCode);
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f8fc] dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <span className="w-10 h-10 rounded-lg bg-[#3569e8] text-white font-display font-bold text-lg flex items-center justify-center">
            C
          </span>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Loading Campus Care...
          </p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <AuthPage />;
  }

  if (needsEmailVerification) {
    return <VerifyEmailPage />;
  }

  if (needsOnboarding || !profile) {
    return <StudentRegistrationPage />;
  }

  if (profile.status === 'Suspended' && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f8fc] dark:bg-slate-950 p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            Account Suspended
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            Your Campus Care account is currently suspended. Contact campus administration to restore access.
          </p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="px-5 py-2.5 rounded-lg bg-[#17243b] text-white text-sm font-semibold cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const meta = PAGE_META[activePage];

  return (
    <Layout
      profile={profile}
      isAdmin={isAdmin}
      activePage={activePage}
      unreadCount={unreadCount}
      pageTitle={meta.title}
      pageSubtitle={meta.subtitle}
      onNavigate={(page) => handleNavigate(page)}
      onSignOut={() => void signOut()}
    >
      {activePage === 'dashboard' && (
        <StudentDashboardPage
          profile={profile}
          issues={issues}
          notifications={notifications}
          loading={dataLoading}
          onNavigate={handleNavigate}
          onRefresh={loadWorkspaceData}
        />
      )}
      {activePage === 'report' && (
        <ReportIssuePage
          profile={profile}
          contact={contact}
          settings={settings}
          onCreated={async () => {
            await loadWorkspaceData();
          }}
          onNavigate={handleNavigate}
        />
      )}
      {activePage === 'my-issues' && (
        <MyIssuesPage
          issues={issues}
          loading={dataLoading}
          onRefresh={loadWorkspaceData}
          onNavigate={handleNavigate}
        />
      )}
      {activePage === 'track' && (
        <TrackIssuePage
          issues={issues}
          initialIssueCode={trackCode}
          onNavigate={(page) => handleNavigate(page)}
        />
      )}
      {activePage === 'notifications' && (
        <NotificationsPage
          notifications={notifications}
          loading={dataLoading}
          onRefresh={loadWorkspaceData}
          onNavigate={handleNavigate}
        />
      )}
      {activePage === 'profile' && (
        <ProfilePage
          profile={profile}
          contact={contact}
          isAdmin={isAdmin}
          issues={issues}
          onRefreshAccount={refreshUserData}
          onNavigate={(page) => handleNavigate(page)}
        />
      )}
      {activePage === 'settings' && (
        <SettingsPage
          profile={profile}
          settings={settings}
          onSaved={refreshUserData}
        />
      )}
      {activePage === 'admin-request' && !isAdmin && (
        <AdminRequestPage profile={profile} contact={contact} />
      )}
      {activePage === 'admin' && isAdmin && (
        <AdminDashboardPage profile={profile} onDataChanged={loadWorkspaceData} />
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
