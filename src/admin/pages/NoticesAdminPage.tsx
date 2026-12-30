import React, { useEffect, useState } from 'react';
import {
  Archive,
  Building2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Megaphone,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminNotice,
  AudienceSegmentOption,
  NoticeAudience,
  NoticeAudienceOptions,
  NoticeCategory,
  NoticePriority,
  NoticeStatus,
} from '../types/admin';
import { adminApi } from '../services/adminApi';

interface NoticesAdminPageProps {
  initialOpenCreate?: boolean;
}

/** A TEXT[] column arrives as an array, but a seeded or hand-edited row can
 * arrive as the Postgres literal "{Y3,CSE}". Both mean one list. */
const toSegmentList = (value: string[] | string | undefined | null): string[] => {
  if (Array.isArray(value)) return value.map((entry) => String(entry).trim()).filter(Boolean);
  if (typeof value === 'string') {
    return value
      .replace(/^\{|\}$/g, '')
      .split(',')
      .map((entry) => entry.replace(/^"|"$/g, '').trim())
      .filter(Boolean);
  }
  return [];
};

const isSameSegment = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Order- and case-insensitive fingerprint of a year/branch selection, so the
 * reach count on screen can be checked against the chips that produced it. */
const reachKeyOf = (years: string[], branches: string[]) =>
  [...years, ...branches].map((entry) => entry.toLowerCase()).sort().join('|');

/**
 * The one honest sentence under the pickers. It says "accounts", never
 * "students": user_audience counts sign-ins, and the same person with two
 * accounts is counted twice. A null reach (the count could not be read) is
 * reported as unknown instead of as the misleading 0.
 */
function reachCopy(audience: NoticeAudience, reach: number | null): string {
  if (reach === null) return 'Reach unknown — the account counts could not be read just now.';
  if (reach > 0) {
    return `Reaches ~${reach} known account${reach === 1 ? '' : 's'}, counted from accounts that signed in within the last 400 days.`;
  }
  return audience === 'Students'
    ? 'Reaches 0 known accounts — no student in the directory is classified this way yet, so nobody would receive it.'
    : 'Reaches 0 known student accounts — nobody in the directory is classified this way yet, so only staff would receive it.';
}

/** The year and branch labels a stored notice carries, in that order. Empty for
 * an untargeted notice, which is most of them. */
function previewSegments(notice: AdminNotice): string[] {
  return [...toSegmentList(notice.audienceYears), ...toSegmentList(notice.audienceBranches)];
}

interface SegmentChipPickerProps {
  label: string;
  icon: React.ReactNode;
  options: AudienceSegmentOption[];
  selected: string[];
  onToggle: (value: string) => void;
  onClear: () => void;
}

/**
 * Optional multi-select for one year/branch dimension. Nothing pressed means
 * "do not narrow", which is exactly how every notice published before this
 * feature behaves, so opening an old notice and saving it changes nothing.
 */
const SegmentChipPicker: React.FC<SegmentChipPickerProps> = ({ label, icon, options, selected, onToggle, onClear }) => {
  // A value stored on an older notice stays visible even if the directory no
  // longer reports it, so editing such a notice cannot silently retarget it.
  const rows = [...options];
  selected.forEach((value) => {
    if (!rows.some((option) => isSameSegment(option.value, value))) rows.push({ value, accounts: 0 });
  });

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#D5E2F0] bg-[#F8FBFF]/60 p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#232C3B]">
          {icon}
          <span>{label}</span>
        </div>
        <p className="mt-1 text-[10px] font-medium leading-relaxed text-[#64748B]">
          No {label.toLowerCase()} reported by the Google Workspace directory yet. These values are read
          from each account&apos;s organisational unit when it signs in, so a notice cannot be narrowed this
          way until accounts appear here.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#232C3B]">
        {icon}
        <span>{label}</span>
        {selected.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="ml-auto text-[10px] font-bold text-blue-600 hover:text-blue-700"
          >
            Clear
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${label} — select any number`}>
        {rows.map((option) => {
          const active = selected.some((value) => isSameSegment(value, option.value));
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(option.value)}
              title={`${option.accounts} known account${option.accounts === 1 ? '' : 's'} in the directory`}
              className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                active
                  ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                  : 'border-[#D5E2F0] bg-white text-[#2F3C50] hover:border-blue-300 hover:bg-blue-50/60'
              }`}
            >
              {option.value}
              <span className={`ml-1 font-semibold ${active ? 'text-blue-100' : 'text-[#94A3B8]'}`}>
                {option.accounts}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const NoticesAdminPage: React.FC<NoticesAdminPageProps> = ({ initialOpenCreate = false }) => {
  const [notices, setNotices] = useState<AdminNotice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedAudience, setSelectedAudience] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(initialOpenCreate);
  const [editingNotice, setEditingNotice] = useState<AdminNotice | null>(null);
  const [previewNotice, setPreviewNotice] = useState<AdminNotice | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoticeCategory>('Academic');
  const [audience, setAudience] = useState<NoticeAudience>('All');
  // Optional year/branch narrowing, read from the Google Workspace organisational
  // unit at login (SPEC.md §14). Both empty = no narrowing.
  const [audienceYears, setAudienceYears] = useState<string[]>([]);
  const [audienceBranches, setAudienceBranches] = useState<string[]>([]);
  const [audienceOptions, setAudienceOptions] = useState<NoticeAudienceOptions>({ years: [], branches: [] });
  /** The last count read, tagged with the selection it belongs to: a reply that
   * no longer matches the chips on screen is not shown. `accounts` is null when
   * the count itself could not be read. */
  const [reach, setReach] = useState<{ key: string; accounts: number | null } | null>(null);
  const [priority, setPriority] = useState<NoticePriority>('Medium');
  const [status, setStatus] = useState<NoticeStatus>('published');

  // TTL & Attachment fields
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentSize, setAttachmentSize] = useState('');
  const [ttlOption, setTtlOption] = useState<'never' | '7' | '30' | '90' | 'custom'>('never');
  const [customExpiryDate, setCustomExpiryDate] = useState('');

  // Derived during render, never stored: the chips are the only source of truth
  // about who this notice is narrowed to.
  const isNarrowed = audienceYears.length > 0 || audienceBranches.length > 0;
  const currentReachKey = reachKeyOf(audienceYears, audienceBranches);
  // undefined = no count for this selection yet, null = the count failed to load.
  const reachAccounts = isNarrowed && reach && reach.key === currentReachKey ? reach.accounts : undefined;

  const loadNotices = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.fetchNotices();
      setNotices(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load notices.');
    } finally {
      setLoading(false);
    }
  };

  /** Never fetched from a hard-coded list: the chips show what the directory
   * has reported, so a branch the college never created cannot be offered. */
  const loadAudienceOptions = async () => {
    try {
      setAudienceOptions(await adminApi.fetchNoticeAudienceOptions());
    } catch {
      // The picker falls back to its explanatory empty state.
      setAudienceOptions({ years: [], branches: [] });
    }
  };

  useEffect(() => {
    void loadNotices();
    void loadAudienceOptions();
  }, []);

  // "Reaches ~N accounts" is a hint recomputed as the publisher picks, so a
  // click does not fire five requests; it stays quiet while nothing is picked.
  useEffect(() => {
    if (!isModalOpen || !isNarrowed) return undefined;

    const key = currentReachKey;
    let stale = false;
    const timer = window.setTimeout(() => {
      void adminApi.fetchNoticeReach(audienceYears, audienceBranches).then((accounts) => {
        // Tagged with the selection it counted, so a late answer for an earlier
        // click is ignored rather than shown against the wrong chips.
        if (!stale) setReach({ key, accounts });
      });
    }, 300);

    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [isModalOpen, isNarrowed, currentReachKey, audienceYears, audienceBranches]);

  const toggleSegment = (kind: 'year' | 'branch', value: string) => {
    const setter = kind === 'year' ? setAudienceYears : setAudienceBranches;
    setter((current) =>
      current.some((entry) => isSameSegment(entry, value))
        ? current.filter((entry) => !isSameSegment(entry, value))
        : [...current, value]
    );
  };

  const openCreateModal = () => {
    setEditingNotice(null);
    setTitle('');
    setContent('');
    setCategory('Academic');
    setAudience('All');
    setAudienceYears([]);
    setAudienceBranches([]);
    setReach(null);
    setPriority('Medium');
    setStatus('published');
    setAttachmentUrl('');
    setAttachmentName('');
    setAttachmentSize('');
    setTtlOption('never');
    setCustomExpiryDate('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (n: AdminNotice) => {
    setEditingNotice(n);
    setTitle(n.title);
    setContent(n.content);
    setCategory(n.category);
    setAudience(n.audience);
    setAudienceYears(toSegmentList(n.audienceYears));
    setAudienceBranches(toSegmentList(n.audienceBranches));
    setReach(null);
    setPriority(n.priority);
    setStatus(n.status);
    setAttachmentUrl(n.attachmentUrl || '');
    setAttachmentName(n.attachmentName || '');
    setAttachmentSize(n.attachmentSize || '');

    if (!n.expiresAt) {
      setTtlOption('never');
      setCustomExpiryDate('');
    } else {
      setTtlOption('custom');
      setCustomExpiryDate(new Date(n.expiresAt).toISOString().split('T')[0]);
    }

    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      setFormError('Attachment file size must be under 8MB.');
      return;
    }

    let formattedSize = '';
    if (file.size < 1024 * 1024) {
      formattedSize = `${(file.size / 1024).toFixed(1)} KB`;
    } else {
      formattedSize = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentUrl(reader.result);
        setAttachmentName(file.name);
        setAttachmentSize(formattedSize);
        setFormError(null);
      }
    };
    reader.onerror = () => {
      setFormError('Failed to read selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setAttachmentUrl('');
    setAttachmentName('');
    setAttachmentSize('');
  };

  const calculateExpiresAt = (): string | null => {
    if (ttlOption === 'never') return null;
    const now = Date.now();
    if (ttlOption === '7') return new Date(now + 7 * 86400000).toISOString();
    if (ttlOption === '30') return new Date(now + 30 * 86400000).toISOString();
    if (ttlOption === '90') return new Date(now + 90 * 86400000).toISOString();
    if (ttlOption === 'custom' && customExpiryDate) {
      return new Date(`${customExpiryDate}T23:59:59.999Z`).toISOString();
    }
    return null;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Notice title is required.');
      return;
    }
    if (!content.trim()) {
      setFormError('Notice content is required.');
      return;
    }

    setSaving(true);
    setFormError(null);

    const calculatedExpiry = calculateExpiresAt();

    try {
      if (editingNotice) {
        await adminApi.updateNotice(editingNotice.id, {
          title: title.trim(),
          content: content.trim(),
          category,
          audience,
          audienceYears,
          audienceBranches,
          priority,
          status,
          expiresAt: calculatedExpiry,
          attachmentUrl: attachmentUrl.trim() || null,
          attachmentName: attachmentName.trim() || null,
          attachmentSize: attachmentSize.trim() || null,
        });
      } else {
        await adminApi.createNotice({
          title: title.trim(),
          content: content.trim(),
          category,
          audience,
          audienceYears,
          audienceBranches,
          priority,
          status,
          expiresAt: calculatedExpiry,
          attachmentUrl: attachmentUrl.trim() || null,
          attachmentName: attachmentName.trim() || null,
          attachmentSize: attachmentSize.trim() || null,
        });
      }

      setIsModalOpen(false);
      void loadNotices();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save notice.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (notice: AdminNotice) => {
    const nextStatus: NoticeStatus = notice.status === 'published' ? 'draft' : 'published';
    try {
      await adminApi.updateNotice(notice.id, { status: nextStatus });
      void loadNotices();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Status update failed');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminApi.deleteNotice(id);
      setDeleteConfirmId(null);
      void loadNotices();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const filteredNotices = notices.filter((n) => {
    if (selectedCategory !== 'ALL' && n.category !== selectedCategory) return false;
    if (selectedAudience !== 'ALL' && n.audience !== selectedAudience) return false;
    if (selectedStatus !== 'ALL' && n.status !== selectedStatus) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.createdBy.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getExpiryLabel = (n: AdminNotice) => {
    if (!n.expiresAt) return { text: 'No Expiry (Permanent)', isExpired: false };
    const expTime = new Date(n.expiresAt).getTime();
    if (isNaN(expTime)) return { text: 'No Expiry', isExpired: false };

    const isExpired = expTime <= Date.now();
    const formattedDate = new Date(n.expiresAt).toLocaleDateString();
    return {
      text: isExpired ? `Expired on ${formattedDate}` : `Expires: ${formattedDate}`,
      isExpired,
    };
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#232C3B] flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-blue-600" /> Notice Management
          </h1>
          <p className="mt-1 text-xs text-[#64748B] font-medium">
            Publish, update, and manage official university notices with document attachments and TTL expiry dates.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 shadow-sm transition"
        >
          <Plus className="h-4 w-4" /> Create Notice
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-[16px] border border-[#D5E2F0] bg-white p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notice titles, content, authors..."
            className="w-full rounded-xl border border-[#D5E2F0] bg-[#F8FBFF]/60 py-2 pl-9 pr-3 text-xs font-medium text-[#232C3B] focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-[#D5E2F0] bg-white px-3 py-2 text-xs font-semibold text-[#2F3C50] focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            <option value="Academic">Academic</option>
            <option value="Administrative">Administrative</option>
            <option value="Campus">Campus</option>
            <option value="Urgent">Urgent</option>
          </select>

          <select
            value={selectedAudience}
            onChange={(e) => setSelectedAudience(e.target.value)}
            className="rounded-xl border border-[#D5E2F0] bg-white px-3 py-2 text-xs font-semibold text-[#2F3C50] focus:outline-none"
          >
            <option value="ALL">All Audiences</option>
            <option value="All">Target: All</option>
            <option value="Students">Target: Students</option>
            <option value="Staff">Target: Staff</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-xl border border-[#D5E2F0] bg-white px-3 py-2 text-xs font-semibold text-[#2F3C50] focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Main Notice Table */}
      <div className="overflow-hidden rounded-[16px] border border-[#D5E2F0] bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-xs font-semibold text-[#64748B]">
            <RefreshCw className="mx-auto h-6 w-6 animate-spin text-blue-600 mb-2" />
            Loading notices...
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs font-bold text-red-700">{error}</div>
        ) : filteredNotices.length === 0 ? (
          <div className="p-12 text-center text-xs font-semibold text-[#64748B]">
            No notices found matching the filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#D5E2F0] bg-[#F8FBFF]/70 text-[#334155] uppercase font-extrabold tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">Title & Attachment</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Audience</th>
                  <th className="px-4 py-3.5">Status & TTL Expiry</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFF7]">
                {filteredNotices.map((n) => {
                  const expiry = getExpiryLabel(n);
                  return (
                    <tr key={n.id} className="hover:bg-[#F8FBFF]/60 transition">
                      <td className="px-4 py-3.5 max-w-xs">
                        <div className="flex items-center gap-1.5 font-bold text-[#232C3B] truncate">
                          <span className="truncate">{n.title}</span>
                          {n.attachmentUrl && (
                            <span className="flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-700 shrink-0" title={`Attached Document: ${n.attachmentName || 'Document'}${n.attachmentSize ? ` (${n.attachmentSize})` : ''}`}>
                              <Paperclip className="h-3 w-3" /> {n.attachmentSize ? `Doc (${n.attachmentSize})` : 'Doc'}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#64748B] truncate">{n.content}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 font-bold text-blue-700">
                          {n.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[#2F3C50]">{n.audience}</div>
                        {previewSegments(n).length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {previewSegments(n).map((value, index) => (
                              <span
                                key={`${value}-${index}`}
                                className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-700"
                                title="Limited to this year or branch, read from the Google Workspace directory"
                              >
                                {value}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 space-y-1">
                        <div>
                          <button
                            onClick={() => void handleToggleStatus(n)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                              n.status === 'published'
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                            }`}
                            title="Click to toggle published / draft"
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${n.status === 'published' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            <span className="capitalize">{n.status}</span>
                          </button>
                        </div>
                        <div>
                          <span
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                              expiry.isExpired
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : n.expiresAt
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-[#94A3B8] font-medium'
                            }`}
                          >
                            <Clock className="h-2.5 w-2.5" />
                            {expiry.text}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#475569]">
                        {new Date(n.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setPreviewNotice(n)}
                            className="p-1.5 rounded-lg text-[#475569] hover:bg-[#E8EFF7] hover:text-[#232C3B] transition"
                            title="Preview notice"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          <button
                            onClick={() => openEditModal(n)}
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                            title="Edit notice"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          <button
                            onClick={() => setDeleteConfirmId(n.id)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition"
                            title="Delete notice"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#232C3B]/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="w-full max-w-xl rounded-[16px] border border-[#D5E2F0] bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#D5E2F0] pb-3">
              <h2 className="text-base font-black text-[#232C3B]">
                {editingNotice ? 'Edit Notice' : 'Create New Notice'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#E8EFF7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">{formError}</div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#232C3B] mb-1">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter notice title..."
                className="w-full rounded-xl border border-[#D5E2F0] bg-[#F8FBFF]/60 p-2.5 text-xs font-semibold text-[#232C3B] focus:border-blue-500 focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#232C3B] mb-1">Content Body</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
                placeholder="Write full notice description..."
                className="w-full rounded-xl border border-[#D5E2F0] bg-[#F8FBFF]/60 p-2.5 text-xs font-medium text-[#232C3B] focus:border-blue-500 focus:bg-white focus:outline-none"
                required
              />
            </div>

            {/* Document Attachment File Upload */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                  <Paperclip className="h-4 w-4 text-blue-600" />
                  <span>Document Attachment Option</span>
                </div>
                {attachmentUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveAttachment}
                    className="text-[11px] font-bold text-red-600 hover:text-red-700 flex items-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" /> Remove Attachment
                  </button>
                )}
              </div>

              {attachmentUrl ? (
                <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-white p-3 shadow-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                      <FileText className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#232C3B] truncate">
                        {attachmentName || 'Attached Document'}
                      </p>
                      <p className="text-[10px] font-medium text-[#64748B]">
                        {attachmentSize ? `Size: ${attachmentSize}` : 'Document attached'}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                    Attached
                  </span>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-blue-200 rounded-xl p-4 bg-white hover:bg-blue-50/50 cursor-pointer transition text-center">
                  <Upload className="h-6 w-6 text-blue-600 mb-1" />
                  <span className="text-xs font-bold text-[#232C3B]">Upload Document / File</span>
                  <span className="text-[10px] text-[#64748B] font-medium mt-0.5">
                    Click to select PDF, DOC, DOCX, PNG, JPG, or TXT (Max 8MB)
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.txt"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* TTL Expiry Settings */}
            <div className="rounded-xl border border-[#D5E2F0] bg-[#F8FBFF]/60 p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#232C3B]">
                <Clock className="h-4 w-4 text-[#475569]" />
                <span>Notice TTL Expiry Settings</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#232C3B] mb-1">Expiry TTL Preset</label>
                  <select
                    value={ttlOption}
                    onChange={(e) => setTtlOption(e.target.value as 'never' | '7' | '30' | '90' | 'custom')}
                    className="w-full rounded-xl border border-[#D5E2F0] bg-white p-2 text-xs font-semibold text-[#232C3B] focus:outline-none"
                  >
                    <option value="never">No Expiry (Permanent Notice)</option>
                    <option value="7">Expire in 7 Days</option>
                    <option value="30">Expire in 30 Days</option>
                    <option value="90">Expire in 90 Days</option>
                    <option value="custom">Custom Expiry Date</option>
                  </select>
                </div>

                {ttlOption === 'custom' && (
                  <div>
                    <label className="block text-[11px] font-bold text-[#232C3B] mb-1">Select Custom Expiry Date</label>
                    <input
                      type="date"
                      value={customExpiryDate}
                      onChange={(e) => setCustomExpiryDate(e.target.value)}
                      className="w-full rounded-xl border border-[#D5E2F0] bg-white p-2 text-xs font-semibold text-[#232C3B] focus:outline-none"
                      required={ttlOption === 'custom'}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#232C3B] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NoticeCategory)}
                  className="w-full rounded-xl border border-[#D5E2F0] bg-white p-2.5 text-xs font-semibold text-[#232C3B] focus:outline-none"
                >
                  <option value="Academic">Academic</option>
                  <option value="Administrative">Administrative</option>
                  <option value="Campus">Campus</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#232C3B] mb-1">Target Audience</label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value as NoticeAudience)}
                  className="w-full rounded-xl border border-[#D5E2F0] bg-white p-2.5 text-xs font-semibold text-[#232C3B] focus:outline-none"
                >
                  <option value="All">All (Students & Staff)</option>
                  <option value="Students">Students Only</option>
                  <option value="Staff">Staff Only</option>
                </select>
              </div>
            </div>

            {/* Year / Branch narrowing, on top of the role audience above */}
            <div className="rounded-xl border border-[#D5E2F0] bg-[#F8FBFF]/60 p-3.5 space-y-3">
              <div className="text-xs font-bold text-[#232C3B]">
                Narrow by year or branch
                <span className="ml-1 font-semibold text-[#64748B]">(optional)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <SegmentChipPicker
                  label="Academic Year"
                  icon={<GraduationCap className="h-3.5 w-3.5 text-[#475569]" />}
                  options={audienceOptions.years}
                  selected={audienceYears}
                  onToggle={(value) => toggleSegment('year', value)}
                  onClear={() => setAudienceYears([])}
                />
                <SegmentChipPicker
                  label="Branch"
                  icon={<Building2 className="h-3.5 w-3.5 text-[#475569]" />}
                  options={audienceOptions.branches}
                  selected={audienceBranches}
                  onToggle={(value) => toggleSegment('branch', value)}
                  onClear={() => setAudienceBranches([])}
                />
              </div>

              <div className="flex items-start gap-1.5 rounded-xl border border-[#D5E2F0] bg-white p-2.5">
                <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#475569]" />
                <div className="space-y-0.5">
                  <p className={`text-[10px] font-bold ${reachAccounts === null || reachAccounts === 0 ? 'text-amber-700' : 'text-[#475569]'}`}>
                    {!isNarrowed
                      ? 'No year or branch selected — this notice reaches the whole audience chosen above, as it always has.'
                      : reachAccounts === undefined
                        ? 'Counting the accounts that match this selection…'
                        : reachCopy(audience, reachAccounts)}
                  </p>
                  {audience !== 'Students' && audienceYears.length > 0 && (
                    <p className="text-[10px] font-medium text-[#64748B]">
                      Staff organisational units carry no year, so a year only narrows students; staff whose
                      branch matches still receive this notice.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#232C3B] mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as NoticePriority)}
                  className="w-full rounded-xl border border-[#D5E2F0] bg-white p-2.5 text-xs font-semibold text-[#232C3B] focus:outline-none"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#232C3B] mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as NoticeStatus)}
                  className="w-full rounded-xl border border-[#D5E2F0] bg-white p-2.5 text-xs font-semibold text-[#232C3B] focus:outline-none"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D5E2F0]">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-[#475569] hover:text-[#232C3B]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingNotice ? 'Update Notice' : 'Publish Notice'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Preview Modal */}
      {previewNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#232C3B]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-[16px] border border-[#D5E2F0] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#D5E2F0] pb-3">
              <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                Notice Preview
              </span>
              <button
                onClick={() => setPreviewNotice(null)}
                className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#E8EFF7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3 className="text-lg font-black text-[#232C3B]">{previewNotice.title}</h3>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#64748B]">
              <span>Target: {previewNotice.audience}</span>
              {previewSegments(previewNotice).length > 0 && (
                <>
                  <span>·</span>
                  <span className="font-bold text-blue-700">{previewSegments(previewNotice).join(' · ')}</span>
                </>
              )}
              <span>·</span>
              <span>Category: {previewNotice.category}</span>
              <span>·</span>
              <span>By {previewNotice.author}</span>
            </div>

            <div className="rounded-xl bg-[#F8FBFF] p-4 text-xs leading-relaxed text-[#2F3C50] whitespace-pre-wrap">
              {previewNotice.content}
            </div>

            {/* Document Attachment Download Box */}
            {previewNotice.attachmentUrl && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#232C3B] truncate">
                      {previewNotice.attachmentName || 'Attached Document'}
                    </p>
                    {previewNotice.attachmentSize && (
                      <p className="text-[10px] font-medium text-[#64748B]">
                        {previewNotice.attachmentSize}
                      </p>
                    )}
                  </div>
                </div>
                <a
                  href={previewNotice.attachmentUrl}
                  download={previewNotice.attachmentName || 'notice-attachment'}
                  target="_blank"
                  rel="noreferrer"
                  className="flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                >
                  View Attachment <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-[#D5E2F0] text-xs text-[#64748B]">
              <span>{getExpiryLabel(previewNotice).text}</span>
              <button
                onClick={() => setPreviewNotice(null)}
                className="rounded-xl bg-[#2F3C50] px-4 py-2 font-bold text-white"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#232C3B]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-[16px] border border-[#D5E2F0] bg-white p-6 shadow-2xl text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Archive className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-[#232C3B]">Delete Notice?</h3>
            <p className="text-xs text-[#475569] font-medium">
              Are you sure you want to delete this notice? This action will generate an audit log entry.
            </p>

            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="rounded-xl border border-[#D5E2F0] bg-white px-4 py-2 text-xs font-bold text-[#2F3C50]"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleDelete(deleteConfirmId)}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
