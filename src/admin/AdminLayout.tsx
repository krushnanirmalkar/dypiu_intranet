import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Grid2X2,
  Key,
  LayoutDashboard,
  Megaphone,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { UserProfile } from '../types';
import { toTitleCase } from '../data/devPreviewData';

export type AdminTab = 'dashboard' | 'notices' | 'applications' | 'policies' | 'access' | 'audit' | 'notifications';

interface AdminLayoutProps {
  user: UserProfile;
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  onReturnToPortal: () => void;
  onNavigate?: (route: string) => void;
  notifications?: any[];
  unreadCount?: number;
  onMarkNotificationsRead?: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  user,
  activeTab,
  onTabChange,
  onReturnToPortal,
  children,
}) => {
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const adminMainScrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [user.avatar]);

  useEffect(() => {
    if (adminMainScrollRef.current) {
      adminMainScrollRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  const formattedName = toTitleCase(user.name || 'Admin User');
  const userInitial = formattedName.charAt(0).toUpperCase() || 'U';
  const isAdminUser = Boolean(user.isSuperAdmin || user.role === 'admin');
  const portalTitle = isAdminUser ? 'Admin Portal' : 'Service Portal';

  const navItems: { id: AdminTab; label: string; shortLabel: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
    ...(isAdminUser || user.permissions?.canManageNotices ? [{ id: 'notices' as AdminTab, label: 'Notices', shortLabel: 'Notices', icon: Megaphone }] : []),
    ...(isAdminUser || user.permissions?.canManageNotifications ? [{ id: 'notifications' as AdminTab, label: 'Notifications', shortLabel: 'Alerts', icon: Bell }] : []),
    ...(isAdminUser || user.permissions?.canManageApplications ? [{ id: 'applications' as AdminTab, label: 'Applications', shortLabel: 'Apps', icon: Grid2X2 }] : []),
    ...(isAdminUser || user.permissions?.canManagePolicies ? [{ id: 'policies' as AdminTab, label: 'University Policies', shortLabel: 'Policies', icon: BookOpen }] : []),
    ...(isAdminUser || user.permissions?.canManageAccess ? [{ id: 'access' as AdminTab, label: 'Access Control', shortLabel: 'Access', icon: Key }] : []),
    ...(isAdminUser || user.permissions?.canManageAudit ? [{ id: 'audit' as AdminTab, label: 'Audit Log', shortLabel: 'Audit', icon: ShieldCheck }] : []),
  ];

  const handleNavClick = (tab: AdminTab) => {
    onTabChange(tab);
    setIsMobileDrawerOpen(false);
  };

  return (
    <div className="unione-inbox-page !flex-row p-3 sm:p-4 overflow-hidden box-border">
      {/* Mobile Drawer Backdrop */}
      {isMobileDrawerOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#232C3B]/45 backdrop-blur-xs lg:hidden"
          onClick={() => setIsMobileDrawerOpen(false)}
        />
      )}

      {/* Mobile Slide-Over Rail (< lg) */}
      <aside
        className={`
          fixed top-2.5 bottom-2.5 left-2.5 z-40 w-64 rounded-[18px] bg-[#2F3C50] border border-white/10
          shadow-[0_12px_28px_rgba(35,44,59,0.28)] text-white flex flex-col justify-between
          transition-transform duration-200 ease-in-out lg:hidden overflow-y-auto
          ${isMobileDrawerOpen ? 'translate-x-0' : '-translate-x-[calc(100%+20px)]'}
        `}
      >
        <div className="p-4 space-y-5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B6C7DE]">
              {portalTitle}
            </span>
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1.5">
            {navItems.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => handleNavClick(id)}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer
                    ${isActive
                      ? 'bg-[#4E607B] text-white shadow-[inset_0_0_0_1px_rgba(140,200,255,0.55)]'
                      : 'text-[#E8ECF2] hover:bg-[#415169]'
                    }
                  `}
                >
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${isActive ? 'bg-[#5A6F8E]' : 'bg-[#415169]'}`}>
                    <Icon className="h-4 w-4 text-white" />
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-2.5 px-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FDB515] text-[#0B2559] font-bold text-sm overflow-hidden border-2 border-white/80 shrink-0">
              {user.avatar && !avatarError ? (
                <img
                  src={user.avatar}
                  alt={formattedName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitial
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">{formattedName}</p>
              <p className="truncate text-[10px] text-[#B6C7DE]">{user.email}</p>
            </div>
          </div>

          <button
            onClick={onReturnToPortal}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-full bg-white text-xs font-bold text-[#232C3B] hover:bg-[#F8FBFF] transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </aside>

      {/* Desktop Left Navigation Rail (>= lg) matching UniOne Dashboard */}
      <aside
        className="hidden lg:flex lg:w-[100px] lg:min-w-[100px] lg:shrink-0 rounded-[18px] bg-[#2F3C50] border border-white/10 shadow-[0_12px_28px_rgba(35,44,59,0.18)] text-white flex-col items-center justify-between py-4 px-2 overflow-y-auto"
        style={{ scrollbarWidth: 'none' }}
        aria-label={`${portalTitle} navigation`}
      >
        <div className="flex flex-col items-center gap-2.5 w-full">
          <button
            type="button"
            onClick={onReturnToPortal}
            className="ui-rail-btn w-full"
            title="Back to Dashboard"
          >
            <span className="ui-rail-tile">
              <ArrowLeft className="h-5 w-5" />
            </span>
            <span className="ui-rail-label">Dashboard</span>
          </button>

          <div className="ui-rail-sep" aria-hidden="true" />

          {navItems.map(({ id, label, shortLabel, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                className={`ui-rail-btn w-full ${isActive ? 'is-active' : ''}`}
                title={label}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="ui-rail-tile">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="ui-rail-label text-center leading-tight">{shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-2 pt-3 w-full">
          <div className="ui-rail-sep" aria-hidden="true" />
          <div
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FDB515] text-[#0B2559] font-bold text-base overflow-hidden border-2 border-white/80 shadow-sm"
            title={`${formattedName} (${user.email})`}
          >
            {user.avatar && !avatarError ? (
              <img
                src={user.avatar}
                alt={formattedName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              userInitial
            )}
          </div>
        </div>
      </aside>

      {/* Right Column: Top Brand Bar + Workspace Card */}
      <div className="flex-1 min-w-0 lg:ml-3 flex flex-col gap-3 h-full">
        {/* Top Brand Bar matching UniOne Dashboard */}
        <header className="h-14 min-h-[56px] shrink-0 flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen((prev) => !prev)}
              className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl bg-[#2F3C50] text-white shadow-sm shrink-0"
              aria-label="Toggle portal menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <img
              src="/dypiu-official-logo.png"
              alt="D Y Patil International University, Akurdi Pune"
              className="h-9 sm:h-[46px] w-auto object-contain block"
            />
            <span className="hidden sm:block w-px h-8 bg-[#D5DBE4] shrink-0" aria-hidden="true" />
            <img
              src="/unione-logo.png"
              alt="UniOne"
              className="hidden sm:block h-8 sm:h-[38px] w-auto object-contain"
            />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
                isAdminUser
                  ? 'bg-[#E8F4FD] text-[#0074B8] border-[#BAE0F7]'
                  : 'bg-[#FEF6E0] text-[#B45309] border-[#FDE29B]'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${isAdminUser ? 'bg-[#0074B8]' : 'bg-[#F5A80C]'}`} />
              {portalTitle}
            </span>
          </div>
        </header>

        {/* Main Content Workspace Card */}
        <main
          ref={adminMainScrollRef}
          className="flex-1 min-h-0 rounded-[18px] bg-white border border-[#D5E2F0] shadow-[0_12px_32px_rgba(35,44,59,0.06)] p-4 sm:p-5 overflow-y-auto"
        >
          <div className="w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
