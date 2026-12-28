import React, { useEffect, useState } from 'react';
import {
  Clock,
  Eye,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AuditEvent } from '../types/admin';
import { adminApi } from '../services/adminApi';

export const AuditLogAdminPage: React.FC = () => {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [resourceFilter, setResourceFilter] = useState('ALL');
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.fetchAuditLogs();
      setEvents(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load security audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLogs();
  }, []);

  const safeEvents = Array.isArray(events) ? events : [];
  const filteredEvents = safeEvents.filter((e) => {
    if (!e) return false;
    if (resourceFilter !== 'ALL' && e.resourceType !== resourceFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const action = e.action || '';
      const summary = e.summary || '';
      const actorEmail = e.actorEmail || '';
      const resourceId = e.resourceId || '';
      return (
        action.toLowerCase().includes(q) ||
        summary.toLowerCase().includes(q) ||
        actorEmail.toLowerCase().includes(q) ||
        resourceId.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#232C3B] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" /> Administrative Audit Trail
          </h1>
          <p className="mt-1 text-xs text-[#64748B] font-medium">
            Immutable, append-only security log recording all administrative modifications, publication actions, and security events.
          </p>
        </div>

        <button
          onClick={() => void loadLogs()}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#D5E2F0] bg-white px-3.5 py-2 text-xs font-bold text-[#2F3C50] hover:bg-[#F8FBFF] transition"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Audit Trail
        </button>
      </div>

      {/* Filter and Search */}
      <div className="rounded-[16px] border border-[#D5E2F0] bg-white p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit trail by action, summary, admin email..."
            className="w-full rounded-xl border border-[#D5E2F0] bg-[#F8FBFF]/60 py-2 pl-9 pr-3 text-xs font-medium text-[#232C3B] focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={resourceFilter}
          onChange={(e) => setResourceFilter(e.target.value)}
          className="rounded-xl border border-[#D5E2F0] bg-white px-3 py-2 text-xs font-semibold text-[#2F3C50] focus:outline-none"
        >
          <option value="ALL">All Resource Types</option>
          <option value="notice">Notices</option>
          <option value="application">Applications</option>
          <option value="policy">Policies</option>
          <option value="system">System</option>
        </select>
      </div>

      {/* Audit Log Table */}
      <div className="overflow-hidden rounded-[16px] border border-[#D5E2F0] bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-xs font-semibold text-[#64748B]">
            <RefreshCw className="mx-auto h-6 w-6 animate-spin text-emerald-600 mb-2" />
            Loading security audit log...
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs font-bold text-red-700">{error}</div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-12 text-center text-xs font-semibold text-[#64748B]">
            No audit records found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#D5E2F0] bg-[#F8FBFF]/70 text-[#334155] uppercase font-extrabold tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">Timestamp</th>
                  <th className="px-4 py-3.5">Administrator</th>
                  <th className="px-4 py-3.5">Action Event</th>
                  <th className="px-4 py-3.5">Resource</th>
                  <th className="px-4 py-3.5">Summary</th>
                  <th className="px-4 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFF7]">
                {filteredEvents.map((e) => (
                  <tr key={e.id} className="hover:bg-[#F8FBFF]/60 transition">
                    <td className="px-4 py-3.5 whitespace-nowrap text-[#475569] flex items-center gap-1.5 font-medium">
                      <Clock className="h-3.5 w-3.5 text-[#94A3B8]" />
                      {new Date(e.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-[#232C3B]">
                      {e.actorEmail || 'System'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-block font-mono text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        {e.action}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#334155] capitalize">
                      {e.resourceType}
                    </td>
                    <td className="px-4 py-3.5 text-[#232C3B] font-medium max-w-xs truncate">
                      {e.summary}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => setSelectedEvent(e)}
                        className="p-1.5 rounded-lg text-[#475569] hover:bg-[#E8EFF7] transition"
                        title="View request metadata"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Event Details Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#232C3B]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-[16px] border border-[#D5E2F0] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#D5E2F0] pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-black text-[#232C3B]">Audit Event Metadata</h3>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#E8EFF7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 bg-[#F8FBFF] p-3 rounded-xl">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#94A3B8]">Event ID</span>
                  <p className="font-mono font-bold text-[#232C3B]">{selectedEvent.id}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#94A3B8]">Timestamp</span>
                  <p className="font-semibold text-[#232C3B]">{new Date(selectedEvent.timestamp).toLocaleString()}</p>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-[#94A3B8]">Actor Identity</span>
                <p className="font-bold text-[#232C3B]">{selectedEvent.actorEmail} ({selectedEvent.actorSub})</p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-[#94A3B8]">Action & Resource</span>
                <p className="font-mono text-emerald-700 font-bold">{selectedEvent.action} on {selectedEvent.resourceType}:{selectedEvent.resourceId}</p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-[#94A3B8]">Summary</span>
                <p className="font-medium text-[#232C3B]">{selectedEvent.summary}</p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-[#94A3B8]">Request Metadata</span>
                <div className="mt-1 rounded-xl bg-[#2F3C50] p-3 font-mono text-[11px] text-blue-200 space-y-1">
                  <p>Method: {selectedEvent.metadata?.method || (typeof selectedEvent.details === 'object' && selectedEvent.details ? (selectedEvent.details as Record<string, unknown>).method as string : null) || 'N/A'}</p>
                  <p>Path: {selectedEvent.metadata?.path || (typeof selectedEvent.details === 'object' && selectedEvent.details ? (selectedEvent.details as Record<string, unknown>).path as string : null) || 'N/A'}</p>
                  <p>IP Address: {selectedEvent.metadata?.ip || selectedEvent.ip || '127.0.0.1'}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#D5E2F0]">
              <button
                onClick={() => setSelectedEvent(null)}
                className="rounded-xl bg-[#2F3C50] px-4 py-2 text-xs font-bold text-white"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
