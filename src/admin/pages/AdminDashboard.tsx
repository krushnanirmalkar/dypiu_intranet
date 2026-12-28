import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Clock,
  Grid2X2,
  Megaphone,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { AdminNotice, AuditEvent, DashboardStats } from '../types/admin';
import type { UserProfile } from '../../types';
import { adminApi } from '../services/adminApi';
import type { AdminTab } from '../AdminLayout';

interface AdminDashboardProps {
  user?: UserProfile | null;
  onNavigateTab: (tab: AdminTab) => void;
  onOpenCreateNotice: () => void;
  onOpenCreateApplication: () => void;
  onOpenCreatePolicy: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onNavigateTab,
  onOpenCreateNotice,
  onOpenCreateApplication,
  onOpenCreatePolicy,
}) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentNotices, setRecentNotices] = useState<AdminNotice[]>([]);
  const [recentLogs, setRecentLogs] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAdminUser = Boolean(user?.isSuperAdmin || user?.role === 'admin');
  const portalHeading = isAdminUser ? 'DYPIU UniOne Admin Portal' : 'DYPIU UniOne Service Portal';
  const canNotices = Boolean(isAdminUser || user?.permissions?.canManageNotices);
  const canApps = Boolean(isAdminUser || user?.permissions?.canManageApplications);
  const canPolicies = Boolean(isAdminUser || user?.permissions?.canManagePolicies);
  const canAudit = Boolean(isAdminUser || user?.permissions?.canManageAudit);

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.fetchDashboard();
      setStats(data.stats);
      setRecentNotices(data.recentNotices || []);
      setRecentLogs(data.recentAuditLogs || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load admin dashboard data.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#D5E2F0] border-t-[#0074B8]" />
          <p className="mt-3 text-xs font-semibold text-[#64748B]">Loading portal statistics…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center shadow-xs">
        <p className="text-sm font-bold text-red-800">{error}</p>
        <button
          onClick={() => void loadDashboardData()}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-bold text-white hover:bg-red-800 transition"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Hero Banner matching UniOne Dashboard */}
      <div
        className="relative overflow-hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[16px] p-5 text-white shadow-[0_10px_24px_rgba(35,44,59,0.12)]"
        style={{ background: 'linear-gradient(135deg, #2F3C50 0%, #3A5D8A 100%)' }}
      >
        <div
          className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full opacity-25 blur-2xl"
          style={{ background: '#00afef' }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-24 -bottom-14 h-36 w-36 rounded-full opacity-20 blur-2xl"
          style={{ background: '#FDB515' }}
          aria-hidden="true"
        />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold text-[#E8F3FC]">
            {isAdminUser ? 'Full Administrative Access' : 'Delegated Service Access'}
          </span>
          <h1 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-white">{portalHeading}</h1>
          <p className="mt-1 text-xs sm:text-sm text-[#D8E7F7] font-medium">
            {isAdminUser
              ? 'Central management portal for university notices, applications, policies, access control, and audit logs.'
              : 'Manage your assigned university services, notices, applications, and guidelines.'}
          </p>
        </div>
        <button
          onClick={() => void loadDashboardData()}
          className="relative z-10 self-start sm:self-auto flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25 transition cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Data
        </button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {canNotices && (
          <div
            onClick={() => onNavigateTab('notices')}
            className="group cursor-pointer rounded-[16px] border border-[#D5E2F0] bg-[#F8FBFF]/60 p-4 hover:bg-white hover:border-[#0074B8]/40 hover:shadow-[0_8px_24px_rgba(35,44,59,0.08)] transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Active Notices</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F4FD] text-[#0074B8] group-hover:bg-[#0074B8] group-hover:text-white transition">
                <Megaphone className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-[#232C3B]">{stats?.activeNotices ?? 0}</p>
            <p className="mt-1 text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
              <span>● Live on notice board</span>
            </p>
          </div>
        )}

        {canApps && (
          <div
            onClick={() => onNavigateTab('applications')}
            className="group cursor-pointer rounded-[16px] border border-[#D5E2F0] bg-[#F8FBFF]/60 p-4 hover:bg-white hover:border-[#F5A80C]/50 hover:shadow-[0_8px_24px_rgba(35,44,59,0.08)] transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Published Apps</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF6E0] text-[#B45309] group-hover:bg-[#F5A80C] group-hover:text-[#1C1F33] transition">
                <Grid2X2 className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-[#232C3B]">{stats?.publishedApplications ?? 0}</p>
            <p className="mt-1 text-[11px] font-semibold text-[#64748B]">Available to campus roles</p>
          </div>
        )}

        {canPolicies && (
          <div
            onClick={() => onNavigateTab('policies')}
            className="group cursor-pointer rounded-[16px] border border-[#D5E2F0] bg-[#F8FBFF]/60 p-4 hover:bg-white hover:border-[#7C3AED]/40 hover:shadow-[0_8px_24px_rgba(35,44,59,0.08)] transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Active Policies</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EEFE] text-[#7C3AED] group-hover:bg-[#7C3AED] group-hover:text-white transition">
                <BookOpen className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-[#232C3B]">{stats?.activePolicies ?? 0}</p>
            <p className="mt-1 text-[11px] font-semibold text-[#64748B]">University guidelines & policies</p>
          </div>
        )}

        {canAudit && (
          <div
            onClick={() => onNavigateTab('audit')}
            className="group cursor-pointer rounded-[16px] border border-[#D5E2F0] bg-[#F8FBFF]/60 p-4 hover:bg-white hover:border-emerald-400/50 hover:shadow-[0_8px_24px_rgba(35,44,59,0.08)] transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Audit Events</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-[#232C3B]">{stats?.recentActions ?? 0}</p>
            <p className="mt-1 text-[11px] font-semibold text-[#64748B]">Recorded audit history</p>
          </div>
        )}
      </div>

      {/* Quick Action Buttons */}
      {(canNotices || canApps || canPolicies) && (
        <section className="rounded-[16px] border border-[#D5E2F0] bg-[#F8FBFF]/50 p-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-3">Quick Actions</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {canNotices && (
              <button
                onClick={onOpenCreateNotice}
                className="flex items-center justify-center gap-2 rounded-full border border-[#BAE0F7] bg-[#E8F4FD] px-4 py-3 text-xs font-bold text-[#0074B8] hover:bg-[#D6ECFB] transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Create New Notice</span>
              </button>
            )}

            {canApps && (
              <button
                onClick={onOpenCreateApplication}
                className="flex items-center justify-center gap-2 rounded-full border border-[#FDE29B] bg-[#FEF6E0] px-4 py-3 text-xs font-bold text-[#B45309] hover:bg-[#FDECB8] transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add New Application</span>
              </button>
            )}

            {canPolicies && (
              <button
                onClick={onOpenCreatePolicy}
                className="flex items-center justify-center gap-2 rounded-full border border-[#DDD6FE] bg-[#F3EEFE] px-4 py-3 text-xs font-bold text-[#7C3AED] hover:bg-[#E7DDFD] transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Create/Update Policy</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Grid: Recent Notices + Recent Audit Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Recently Published Notices */}
        {canNotices && (
          <section className="rounded-[16px] border border-[#D5E2F0] bg-white p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-[#E8EFF7] pb-3">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-[#0074B8]" />
                  <h3 className="text-sm font-bold text-[#232C3B]">Recently Published Notices</h3>
                </div>
                <button
                  onClick={() => onNavigateTab('notices')}
                  className="text-xs font-bold text-[#0074B8] hover:underline cursor-pointer"
                >
                  View all →
                </button>
              </div>

              <div className="mt-3 space-y-2.5">
                {recentNotices.length > 0 ? (
                  recentNotices.map((notice) => (
                    <div
                      key={notice.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#E8EFF7] bg-[#F8FBFF]/60 p-3.5"
                    >
                      <div>
                        <span className="inline-block rounded-full bg-[#E8F4FD] px-2.5 py-0.5 text-[10px] font-bold text-[#0074B8]">
                          {notice.category}
                        </span>
                        <h4 className="mt-1.5 text-xs font-bold text-[#232C3B]">{notice.title}</h4>
                        <p className="mt-1 text-[11px] text-[#64748B] line-clamp-2">{notice.content}</p>
                      </div>
                      <span className="shrink-0 text-[10px] font-semibold text-[#94A3B8]">
                        {new Date(notice.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-center text-xs text-[#64748B] font-medium">No recent notices found.</p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Recent Security & Admin Audit Log */}
        {canAudit && (
          <section className="rounded-[16px] border border-[#D5E2F0] bg-white p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-[#E8EFF7] pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-[#232C3B]">Recent Audit Activity</h3>
                </div>
                <button
                  onClick={() => onNavigateTab('audit')}
                  className="text-xs font-bold text-[#0074B8] hover:underline cursor-pointer"
                >
                  View full log →
                </button>
              </div>

              <div className="mt-3 space-y-2.5">
                {recentLogs.length > 0 ? (
                  recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EFF7] bg-[#F8FBFF]/60 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-[#232C3B] bg-[#E8EFF7] px-2 py-0.5 rounded-full">
                            {log.action}
                          </span>
                          <span className="truncate text-xs font-bold text-[#232C3B]">{log.summary}</span>
                        </div>
                        <p className="mt-1 text-[10px] text-[#64748B] truncate">By {log.actorEmail}</p>
                      </div>
                      <span className="shrink-0 text-[10px] font-semibold text-[#94A3B8]">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-center text-xs text-[#64748B] font-medium">No audit entries logged yet.</p>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
