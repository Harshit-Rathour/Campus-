import React, { useState } from 'react';
import {
  Bell,
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  SearchCheck,
  Settings,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { AppPage, UserProfile } from '../types';

interface LayoutProps {
  profile: UserProfile;
  isAdmin: boolean;
  activePage: AppPage;
  unreadCount: number;
  pageTitle: string;
  pageSubtitle: string;
  onNavigate: (page: AppPage) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

interface NavEntry {
  id: AppPage;
  label: string;
  Icon: typeof LayoutDashboard;
  badge?: number;
}

export function Layout({
  profile,
  isAdmin,
  activePage,
  unreadCount,
  pageTitle,
  pageSubtitle,
  onNavigate,
  onSignOut,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const workspaceLinks: NavEntry[] = [
    { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { id: 'report', label: 'Report Issue', Icon: FilePlus2 },
    { id: 'my-issues', label: 'My Issues', Icon: FolderKanban },
    { id: 'track', label: 'Track Issue', Icon: SearchCheck },
  ];

  const personalLinks: NavEntry[] = [
    { id: 'profile', label: 'My Profile', Icon: User },
    { id: 'notifications', label: 'Notifications', Icon: Bell, badge: unreadCount },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  const handleSelect = (page: AppPage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 mb-8">
        <button
          type="button"
          onClick={() => handleSelect(isAdmin ? 'admin' : 'dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="w-9 h-9 rounded-lg bg-[#3569e8] text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
            C
          </span>
          <span className="font-display text-lg font-bold text-white tracking-tight">
            Campus<span className="text-[#75a0ff]">Care</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-slate-300 hover:text-white p-1 cursor-pointer"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto space-y-6">
        {isAdmin && (
          <div>
            <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-400">
              Administration
            </p>
            <button
              type="button"
              onClick={() => handleSelect('admin')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activePage === 'admin'
                  ? 'bg-[#29436c] text-white'
                  : 'text-slate-300 hover:bg-[#223554] hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">Admin Console</span>
            </button>
          </div>
        )}

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-400">
            Workspace
          </p>
          <div className="space-y-1">
            {workspaceLinks.map(({ id, label, Icon }) => {
              const active = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#29436c] text-white'
                      : 'text-slate-300 hover:bg-[#223554] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-400">
            Personal
          </p>
          <div className="space-y-1">
            {personalLinks.map(({ id, label, Icon, badge }) => {
              const active = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#29436c] text-white'
                      : 'text-slate-300 hover:bg-[#223554] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </span>
                  {typeof badge === 'number' && badge > 0 && (
                    <span className="font-mono-nums text-xs font-semibold text-[#9bb8ff]">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
            {!isAdmin && (
              <button
                type="button"
                onClick={() => handleSelect('admin-request')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activePage === 'admin-request'
                    ? 'bg-[#29436c] text-white'
                    : 'text-slate-300 hover:bg-[#223554] hover:text-white'
                }`}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span className="truncate">Admin Access</span>
              </button>
            )}
          </div>
        </div>
      </nav>

      <div className="pt-4 mt-4 border-t border-slate-700/60">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-[#223554] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f6f8fc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#17243b] fixed inset-y-0 left-0 px-4 py-6 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/60"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-64 h-full bg-[#17243b] px-4 py-6"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 lg:ml-64 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-[#f6f8fc]/90 dark:bg-slate-950/90 backdrop-blur-sm border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {pageTitle}
              </h2>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
                {pageSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            <button
              type="button"
              onClick={() => handleSelect('notifications')}
              aria-label="Notifications"
              className="relative inline-flex items-center gap-1.5 p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="font-mono-nums text-xs font-semibold text-[#3569e8] dark:text-blue-400">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelect('profile')}
              className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-[#e2eaff] dark:bg-blue-950 text-[#315ec7] dark:text-blue-300 font-display font-bold text-xs flex items-center justify-center shrink-0">
                {profile.initials}
              </span>
              <span className="hidden sm:block text-left min-w-0">
                <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[140px]">
                  {profile.fullName}
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                  {isAdmin ? 'Administrator' : profile.course ? `${profile.course} Student` : 'Student'}
                </span>
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
