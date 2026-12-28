import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import type { NotificationItem } from '../types';
import Dock, { type DockItem } from './Dock';
import { UniOneAssistantModal } from './UniOneAssistantModal';
import { UniOneChatModal } from './UniOneChatModal';

export interface AppNotification {
  id: string;
  title: string;
  tag: string;
  urgent?: boolean;
  body: string;
}

export interface UniOneApp {
  id: string;
  name: string;
  desc: string;
  publisher: string;
  category: string;
  summary: string;
  blurPrimary: string;
  blurSecondary: string;
  iconBg: string;
  iconColor: string;
  publisherColor: string;
  btnBg: string;
  btnColor: string;
  url?: string;
  iconSvg: React.ReactNode;
  notifications: AppNotification[];
}

export type InboxCategory = 'todo' | 'notices' | 'events';
export type InboxGroup = 'Today' | 'This week' | 'Later';

export interface InboxItem {
  id: string;
  title: string;
  source: string;
  tag: string;
  urgent?: boolean;
  category: InboxCategory;
  group: InboxGroup;
  meta: string;
  body: string;
  ctaLabel: string;
  ctaUrl?: string;
}

const UNIONE_APPS: UniOneApp[] = [
  {
    id: 'juno',
    name: 'JUNO ERP',
    desc: 'Academic records and everyday university workflows',
    publisher: 'DYPIU Academic Systems',
    category: 'Academics & ERP',
    summary: 'Manage course registration, open elective choices, attendance records, and semester academic workflows from one unified portal.',
    blurPrimary: '#2B3175',
    blurSecondary: '#38BDF8',
    iconBg: '#2B3175',
    iconColor: '#FFFFFF',
    publisherColor: '#2B3175',
    btnBg: '#2B3175',
    btnColor: '#FFFFFF',
    url: 'https://erp.dypiu.ac.in',
    iconSvg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
      </svg>
    ),
    notifications: [
      {
        id: 'juno-1',
        title: 'Elective choices close today at 5 pm',
        tag: '5 pm',
        urgent: true,
        body: 'Submit your Spring 2026 open elective preferences in JUNO ERP before 5:00 pm today so your allotment is processed in Round 1.'
      },
      {
        id: 'juno-2',
        title: 'Course registration verification complete',
        tag: 'Today',
        body: 'Your enrolled credits for Spring 2026 have been synced with the department timetable.'
      },
      {
        id: 'juno-3',
        title: 'Attendance threshold reminder',
        tag: 'This week',
        body: 'Weekly attendance summaries are updated every Friday evening by faculty coordinators.'
      }
    ]
  },
  {
    id: 'unisync',
    name: 'UniSync',
    desc: 'University communication and collaboration',
    publisher: 'DYPIU Digital Campus',
    category: 'Communication',
    summary: 'Collaborate with faculty, project teams, and campus clubs using integrated channels, meetings, and shared workspaces.',
    blurPrimary: '#F5A80C',
    blurSecondary: '#14B8A6',
    iconBg: '#F5A80C',
    iconColor: '#1C1F33',
    publisherColor: '#B45309',
    btnBg: '#F5A80C',
    btnColor: '#1C1F33',
    url: 'https://teams.microsoft.com',
    iconSvg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21a7 7 0 0 1 14 0M16 3a4 4 0 0 1 0 8M18 14a7 7 0 0 1 4 7" />
      </svg>
    ),
    notifications: [
      {
        id: 'unisync-1',
        title: 'Youth Vision: Art for Social Change updates',
        tag: 'New',
        urgent: true,
        body: 'Event schedules and team briefing channels are live in the Student Activity Centre workspace.'
      },
      {
        id: 'unisync-2',
        title: 'Discrete Mathematics group channel created',
        tag: 'Today',
        body: 'Assignment discussion threads and office-hours links are now pinned in the course channel.'
      }
    ]
  },
  {
    id: 'udms',
    name: 'UDMS',
    desc: 'Your secure digital document repository',
    publisher: 'DYPIU Records Office',
    category: 'Documents',
    summary: 'Access verified academic transcripts, bonafide letters, fee receipts, and official university circulars securely anytime.',
    blurPrimary: '#C2410C',
    blurSecondary: '#F59E0B',
    iconBg: '#C2410C',
    iconColor: '#FFFFFF',
    publisherColor: '#9A3412',
    btnBg: '#C2410C',
    btnColor: '#FFFFFF',
    url: 'https://udms.dypiu.ac.in',
    iconSvg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8" />
      </svg>
    ),
    notifications: [
      {
        id: 'udms-1',
        title: 'Spring 2026 Academic Calendar PDF uploaded',
        tag: 'New',
        urgent: true,
        body: 'The official semester calendar with exam windows and holiday dates is available under Circulars.'
      },
      {
        id: 'udms-2',
        title: 'Previous semester grade sheet archived',
        tag: 'This week',
        body: 'Digitally signed copy of your Fall 2025 grade card is ready for download.'
      }
    ]
  },
  {
    id: 'library',
    name: 'Library',
    desc: 'Books, journals and e-resources',
    publisher: 'DYPIU Central Library',
    category: 'Resources',
    summary: 'Search physical holdings, IEEE/ACM digital journals, reading hall availability, and active book loans.',
    blurPrimary: '#137A4B',
    blurSecondary: '#34D399',
    iconBg: '#137A4B',
    iconColor: '#FFFFFF',
    publisherColor: '#137A4B',
    btnBg: '#137A4B',
    btnColor: '#FFFFFF',
    url: 'https://library.dypiu.ac.in',
    iconSvg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 3h14v18H7a2 2 0 0 1-2-2zM5 17h14M9 7h6" />
      </svg>
    ),
    notifications: [
      {
        id: 'lib-1',
        title: 'Reading hall stays open until 11 pm',
        tag: 'New',
        urgent: true,
        body: 'Extended evening hours are active for the main reading hall and quiet study pods Monday through Saturday.'
      },
      {
        id: 'lib-2',
        title: 'Return Operating System Concepts',
        tag: 'Fri 15 Jan',
        body: 'Your borrowed copy (10th Edition) is due back at the circulation desk or can be renewed online.'
      }
    ]
  },
  {
    id: 'exams',
    name: 'Exams and Results',
    desc: 'Schedules, hall tickets and marks',
    publisher: 'Controller of Examinations',
    category: 'Assessments',
    summary: 'Download examination hall tickets, view seating plans, check internal marks, and review published semester results.',
    blurPrimary: '#0E7490',
    blurSecondary: '#10B981',
    iconBg: '#0E7490',
    iconColor: '#FFFFFF',
    publisherColor: '#0E7490',
    btnBg: '#0E7490',
    btnColor: '#FFFFFF',
    url: 'https://exams.dypiu.ac.in',
    iconSvg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 4h16v16H4zM8 12l3 3 5-6" />
      </svg>
    ),
    notifications: [
      {
        id: 'exams-1',
        title: 'Mid-semester examination blueprint published',
        tag: 'This week',
        body: 'Subject-wise assessment weightage and seating guidelines have been shared by the Examination Cell.'
      },
      {
        id: 'exams-2',
        title: 'Re-evaluation window closed',
        tag: 'Archived',
        body: 'Updated marksheets following Fall 2025 verification have been finalized.'
      }
    ]
  }
];

const INBOX_ITEMS: InboxItem[] = [
  {
    id: 'elective-todo',
    title: 'Choose your elective',
    source: 'JUNO ERP',
    tag: '5 pm',
    urgent: true,
    category: 'todo',
    group: 'Today',
    meta: 'JUNO ERP, due today at 5 pm',
    body: 'Submit your Spring 2026 open elective preferences in JUNO ERP before 5:00 pm today so your allotment is processed in Round 1.',
    ctaLabel: 'Open JUNO ERP',
    ctaUrl: 'https://erp.dypiu.ac.in'
  },
  {
    id: 'elective-notice',
    title: 'Elective choices close today at 5 pm',
    source: 'Academic Cell',
    tag: 'New',
    urgent: true,
    category: 'notices',
    group: 'Today',
    meta: 'Academic Cell · Notice',
    body: 'Students across all undergraduate tracks must lock their Spring 2026 elective selection by 5:00 pm. Late requests will be routed to remaining seat pools.',
    ctaLabel: 'Open JUNO ERP',
    ctaUrl: 'https://erp.dypiu.ac.in'
  },
  {
    id: 'library-hours',
    title: 'Reading hall stays open until 11 pm',
    source: 'Central Library',
    tag: 'New',
    urgent: true,
    category: 'notices',
    group: 'Today',
    meta: 'Central Library · Notice',
    body: 'Extended evening hours are active for the main reading hall and quiet study pods from Monday through Saturday until 11:00 pm.',
    ctaLabel: 'Open Library',
    ctaUrl: 'https://library.dypiu.ac.in'
  },
  {
    id: 'welcome-address',
    title: 'Welcome address',
    source: 'Auditorium',
    tag: '4 pm',
    category: 'events',
    group: 'Today',
    meta: 'Auditorium · Today at 4:00 pm',
    body: 'Join the Spring semester welcome address with faculty leads, student council representatives, and club showcases at the main auditorium.',
    ctaLabel: 'View Timetable',
    ctaUrl: 'https://timetable.dypiu.ac.in'
  },
  {
    id: 'return-os-book',
    title: 'Return Operating System Concepts',
    source: 'Library',
    tag: 'Fri 15 Jan',
    category: 'todo',
    group: 'This week',
    meta: 'Library · Due Fri 15 Jan',
    body: 'Your borrowed copy of Operating System Concepts (10th Edition) is due back at the Central Library circulation desk or can be renewed online.',
    ctaLabel: 'Open Library',
    ctaUrl: 'https://library.dypiu.ac.in'
  },
  {
    id: 'youth-vision',
    title: 'Youth Vision: Art for Social Change',
    source: 'Student Activity Centre',
    tag: 'Sat 16',
    category: 'events',
    group: 'This week',
    meta: 'Student Activity Centre · Sat 16 Jan',
    body: 'Campus-wide exhibition and design workshop hosted by Yuva Kala at the Student Activity Centre. Student passes are available at the desk.',
    ctaLabel: 'Open UniSync',
    ctaUrl: 'https://teams.microsoft.com'
  },
  {
    id: 'semester-fee',
    title: 'Pay the semester fee',
    source: 'Fees and Payments',
    tag: 'Wed 20 Jan',
    category: 'todo',
    group: 'Later',
    meta: 'Fees and Payments · Due Wed 20 Jan',
    body: 'Spring 2026 tuition and hostel fee challans are ready. Complete online payment or download your receipt from the Fees and Payments portal.',
    ctaLabel: 'Open Fees and Payments'
  },
  {
    id: 'placement-orientation',
    title: 'Placement orientation',
    source: 'Seminar Hall',
    tag: 'Thu 21',
    category: 'events',
    group: 'Later',
    meta: 'Seminar Hall · Thu 21 Jan',
    body: 'Career Development Cell briefing covering summer internship timelines, resume reviews, and upcoming recruiter visits.',
    ctaLabel: 'Open Placements',
    ctaUrl: 'https://placements.dypiu.ac.in'
  }
];

const CLASSES_TODAY = [
  { time: '9:00', name: 'Data Structures', room: 'Room 302', status: 'done' as const },
  { time: '10:00', name: 'Discrete Mathematics', room: 'Room 302', status: 'now' as const },
  { time: '11:15', name: 'Database Lab', room: 'Lab 4', status: 'upcoming' as const },
  { time: '2:00', name: 'Operating Systems', room: 'Room 210', status: 'upcoming' as const }
];

const INBOX_GROUPS: InboxGroup[] = ['Today', 'This week', 'Later'];

interface UniOneDashboardPageProps {
  user?: {
    name?: string;
    email?: string;
    role?: string;
    roleTitle?: string;
    collegeId?: string;
    department?: string;
    yearOrDesignation?: string;
    avatar?: string;
    isSuperAdmin?: boolean;
    hasAdminPortalAccess?: boolean;
    permissions?: {
      allowedServices?: string[];
      accessLevel?: string;
    };
  };
  onNavigate?: (page: string) => void;
  showBirthdayProp?: boolean;
  notifications?: NotificationItem[];
  unreadCount?: number;
  onMarkNotificationsRead?: () => void;
}

export const UniOneDashboardPage: React.FC<UniOneDashboardPageProps> = ({
  user,
  onNavigate,
  showBirthdayProp = true,
  notifications = [],
  unreadCount = 0,
  onMarkNotificationsRead
}) => {
  const [chatOpen, setChatOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [mayaNudgeVisible, setMayaNudgeVisible] = useState(false);
  const [mayaNudgeDismissed, setMayaNudgeDismissed] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('unione_maya_nudge_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [mayaNudgeIndex, setMayaNudgeIndex] = useState(0);
  const [mayaNudgePos, setMayaNudgePos] = useState<{ top: number; left: number } | null>(null);
  const mayaBtnRef = useRef<HTMLButtonElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const [appsOpen, setAppsOpen] = useState(false);
  const appsButtonRef = useRef<HTMLButtonElement>(null);
  const appsDrawerRef = useRef<HTMLElement>(null);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 900px)').matches : false
  );
  const [searchQuery] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 900px)');
    const onChange = (event: MediaQueryListEvent) => setIsCompactViewport(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatar]);

  useEffect(() => {
    if (!appsOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAppsOpen(false);
    };
    const onClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        appsDrawerRef.current &&
        !appsDrawerRef.current.contains(target) &&
        (!appsButtonRef.current || !appsButtonRef.current.contains(target))
      ) {
        setAppsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, [appsOpen]);

  useEffect(() => {
    if (!notificationsOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotificationsOpen(false);
    };
    const onClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, [notificationsOpen]);

  useEffect(() => {
    if (!profileOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [profileOpen]);

  useEffect(() => {
    if (assistantOpen || mayaNudgeDismissed) {
      setMayaNudgeVisible(false);
      return undefined;
    }

    let hideTimer: number | undefined;
    let intervalTimer: number | undefined;

    const showNudge = (advance: boolean) => {
      if (advance) {
        setMayaNudgeIndex((prev) => (prev + 1) % 3);
      }
      setMayaNudgeVisible(true);
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        setMayaNudgeVisible(false);
      }, 5500);
    };

    const initialTimer = window.setTimeout(() => {
      showNudge(false);
      intervalTimer = window.setInterval(() => {
        showNudge(true);
      }, 22000);
    }, 3500);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearTimeout(hideTimer);
      window.clearInterval(intervalTimer);
    };
  }, [assistantOpen, mayaNudgeDismissed]);

  useEffect(() => {
    if (!mayaNudgeVisible || assistantOpen) return undefined;

    const updatePos = () => {
      const rect = mayaBtnRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (isCompactViewport) {
        setMayaNudgePos({ top: rect.bottom + 12, left: Math.max(16, rect.right - 180) });
      } else {
        setMayaNudgePos({ top: rect.top + rect.height / 2, left: rect.right + 16 });
      }
    };

    updatePos();
    window.addEventListener('resize', updatePos);
    return () => window.removeEventListener('resize', updatePos);
  }, [mayaNudgeVisible, assistantOpen, isCompactViewport]);
  const [activeTab, setActiveTab] = useState<'all' | InboxCategory>('all');
  const [selectedId, setSelectedId] = useState<string>('elective-todo');
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});
  const [wished, setWished] = useState(false);

  const fullName = user?.name?.trim() || 'Krushna';
  const rawFirstName = fullName.split(/\s+/)[0] || 'Krushna';
  const displayName = rawFirstName
    ? rawFirstName.charAt(0).toUpperCase() + rawFirstName.slice(1).toLowerCase()
    : 'Krushna';
  const roleName =
    user?.roleTitle ||
    (user?.role === 'staff' ? 'Faculty' : user?.role === 'admin' ? 'Administrator' : 'Student');
  const isAdminUser = Boolean(user?.isSuperAdmin || user?.role === 'admin');
  const hasPortalAccess = Boolean(
    isAdminUser ||
    user?.hasAdminPortalAccess ||
    user?.permissions?.allowedServices?.length
  );
  const portalButtonLabel = isAdminUser ? 'Admin Portal' : 'Service Portal';

  const visibleNotifications = useMemo(() => {
    const role = user?.role;
    if (!role) return notifications;
    return notifications.filter(
      (item) => !item.targetRoles?.length || item.targetRoles.includes(role as 'student' | 'staff' | 'admin')
    );
  }, [notifications, user?.role]);

  const userInitial = displayName.charAt(0).toUpperCase() || 'K';

  const now = new Date();
  const hour = now.getHours();
  const greetingText = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const formattedDate = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INBOX_ITEMS.filter((item) => {
      const matchesTab = activeTab === 'all' || item.category === activeTab;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [activeTab, searchQuery]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return UNIONE_APPS;
    return UNIONE_APPS.filter(
      (app) => app.name.toLowerCase().includes(q) || app.desc.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const dockItems: DockItem[] = useMemo(
    () =>
      filteredApps.map((app) => ({
        icon: app.iconSvg,
        label: app.name,
        active: selectedAppId === app.id,
        onClick: () => setSelectedAppId(app.id),
        menu: [
          { label: 'View details', onClick: () => setSelectedAppId(app.id) },
          ...(app.url
            ? [
                { separator: true },
                {
                  label: 'Open in new tab',
                  onClick: () => window.open(app.url, '_blank', 'noopener,noreferrer')
                }
              ]
            : [])
        ]
      })),
    [filteredApps, selectedAppId]
  );

  const selectedItem =
    INBOX_ITEMS.find((item) => item.id === selectedId) || filteredItems[0] || INBOX_ITEMS[0];
  const selectedApp = UNIONE_APPS.find((app) => app.id === selectedAppId) || null;
  const isSelectedDone = !!completedIds[selectedItem.id];

  const toggleDone = (id: string) => {
    setCompletedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="page-root unione-inbox-page">
      {/* ─── Full-Height Shell (Left Rail + Apps Column extend to top) ─── */}
      <div className="ui-shell">
        {/* Left Floating Main Apps Dock */}
        <aside className="ui-rail" aria-label="Main Apps Dock">
          <button
            ref={appsButtonRef}
            type="button"
            className="ui-rail-btn"
            aria-expanded={appsOpen}
            aria-label="Toggle Apps drawer"
            onClick={() => setAppsOpen((prev) => !prev)}
          >
            <span className="ui-rail-tile">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="5" cy="5" r="2" />
                <circle cx="12" cy="5" r="2" />
                <circle cx="19" cy="5" r="2" />
                <circle cx="5" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="19" cy="12" r="2" />
                <circle cx="5" cy="19" r="2" />
                <circle cx="12" cy="19" r="2" />
                <circle cx="19" cy="19" r="2" />
              </svg>
            </span>
            <span className="ui-rail-label">Apps</span>
          </button>

          <span className="ui-rail-sep" aria-hidden="true" />

          <button
            type="button"
            className={`ui-rail-btn ${!selectedAppId ? 'is-active' : ''}`}
            aria-label="Home"
            onClick={() => setSelectedAppId(null)}
          >
            <span className="ui-rail-tile">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
              </svg>
            </span>
            <span className="ui-rail-label">Home</span>
          </button>

          <button
            type="button"
            className="ui-rail-btn"
            aria-label="Mail"
            onClick={() => setChatOpen(true)}
          >
            <span className="ui-rail-tile">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 7l9 6 9-6" />
              </svg>
            </span>
            <span className="ui-rail-label">Mail</span>
          </button>

          <button
            type="button"
            className="ui-rail-btn"
            aria-label="Schedule"
            onClick={() => setSelectedAppId(null)}
          >
            <span className="ui-rail-tile">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
            </span>
            <span className="ui-rail-label">Schedule</span>
          </button>

          <div className="ui-rail-bottom">
            <button
              ref={mayaBtnRef}
              type="button"
              className={`ui-rail-btn ${assistantOpen ? 'is-active' : ''}`}
              aria-label="Maya"
              aria-expanded={assistantOpen}
              onClick={() => {
                setMayaNudgeVisible(false);
                setProfileOpen(false);
                setAssistantOpen((prev) => !prev);
              }}
            >
              <span className="ui-rail-tile">
                <img src="/maya-mascot.jpg" alt="" className="ui-maya-mascot" />
              </span>
              <span className="ui-rail-label">Maya</span>
            </button>

            <button
              type="button"
              className={`ui-rail-btn ${profileOpen ? 'is-active' : ''}`}
              aria-label="Account"
              aria-expanded={profileOpen}
              onClick={() => {
                setAssistantOpen(false);
                setProfileOpen((prev) => !prev);
              }}
            >
              <span className="ui-rail-tile">
                {user?.avatar && !avatarError ? (
                  <img
                    src={user.avatar}
                    alt={fullName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
                  />
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20a8 8 0 0 1 16 0" />
                  </svg>
                )}
              </span>
              <span className="ui-rail-label">Account</span>
            </button>
          </div>
        </aside>

        {/* Center Column: Top Brand Bar + Main Workspace */}
        <div className="ui-workspace-wrap">
          <header className="ui-top-brand-bar" aria-label="University and UniOne branding">
            <img
              src="/dypiu-official-logo.png"
              alt="D Y Patil International University, Akurdi Pune"
              className="ui-brand-logo-dypiu"
            />
            <span className="ui-brand-divider" aria-hidden="true" />
            <span className="ui-unione-logo-wrap">
              <img
                src="/unione-logo.png"
                alt="UniOne"
                className="ui-brand-logo-unione"
              />
            </span>

            <div
              ref={notificationsRef}
              style={{ marginLeft: 'auto', position: 'relative', display: 'flex', alignItems: 'center' }}
            >
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((prev) => !prev)}
                style={{
                  position: 'relative',
                  width: '42px',
                  height: '42px',
                  borderRadius: '999px',
                  background: notificationsOpen ? '#F8FBFF' : '#FFFFFF',
                  border: notificationsOpen ? '1px solid #0074B8' : '1px solid #D5E2F0',
                  color: notificationsOpen ? '#0074B8' : '#232C3B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(35, 44, 59, 0.06)',
                  transition: 'all 0.15s ease'
                }}
              >
                <Bell size={19} strokeWidth={2} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-3px',
                      right: '-3px',
                      minWidth: '18px',
                      height: '18px',
                      padding: '0 5px',
                      borderRadius: '999px',
                      background: '#EF4444',
                      color: '#FFFFFF',
                      fontSize: '10px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid #F4F6F9'
                    }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 10px)',
                    right: 0,
                    width: '360px',
                    maxWidth: 'calc(100vw - 32px)',
                    borderRadius: '18px',
                    background: '#FFFFFF',
                    border: '1px solid #D5E2F0',
                    boxShadow: '0 18px 44px rgba(35, 44, 59, 0.16)',
                    overflow: 'hidden',
                    zIndex: 60
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 16px',
                      borderBottom: '1px solid #E8EFF7',
                      background: '#F8FBFF'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 700, color: '#232C3B' }}>
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: '#E8F4FD',
                            color: '#0074B8',
                            fontSize: '11px',
                            fontWeight: 700
                          }}
                        >
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && onMarkNotificationsRead && (
                      <button
                        type="button"
                        onClick={onMarkNotificationsRead}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          border: 0,
                          background: 'transparent',
                          color: '#0074B8',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <CheckCheck size={14} />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div style={{ maxHeight: '360px', overflowY: 'auto', padding: '8px' }}>
                    {visibleNotifications.length > 0 ? (
                      visibleNotifications.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '12px',
                            background: item.isRead ? 'transparent' : '#F8FBFF',
                            border: item.isRead ? '1px solid transparent' : '1px solid #E8EFF7',
                            marginBottom: '6px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                            <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#232C3B' }}>
                              {item.title}
                            </span>
                            {!item.isRead && (
                              <span
                                style={{
                                  width: '7px',
                                  height: '7px',
                                  borderRadius: '50%',
                                  background: '#0074B8',
                                  flexShrink: 0
                                }}
                              />
                            )}
                          </div>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', lineHeight: 1.45, color: '#475569' }}>
                            {item.message}
                          </p>
                          <span style={{ display: 'inline-block', marginTop: '4px', fontSize: '10.5px', color: '#94A3B8', fontWeight: 600 }}>
                            {item.timestamp}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p style={{ margin: 0, padding: '24px 12px', textAlign: 'center', fontSize: '12.5px', color: '#64748B' }}>
                        You're all caught up — no notifications.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </header>

          <div className="ui-workspace-body">
            {/* Secondary Sub-Apps Dock (smaller floating NPM Dock) */}
            <nav
              ref={appsDrawerRef}
              className="ui-apps-drawer"
              aria-label="Sub-Apps Dock"
              aria-hidden={!appsOpen}
              data-open={appsOpen ? 'true' : 'false'}
            >
              <Dock
                items={dockItems}
                className="ui-apps-dock"
                position={isCompactViewport ? 'top' : 'left'}
                theme="dark"
                baseItemSize={isCompactViewport ? 32 : 38}
                magnification={isCompactViewport ? 46 : 52}
                panelHeight={isCompactViewport ? 40 : 46}
                distance={130}
                gap={isCompactViewport ? 22 : 24}
                roundness={1}
                bounce
                autoHide={false}
                tiles
                showLabels
                showIndicators
                showBadges={false}
                accentColor="#3A5D8A"
              />
            </nav>

        {/* Center Workspace */}
        <main className={`ui-center ${selectedApp ? 'is-app-view' : ''}`}>
          {selectedApp ? (
            <div className="ui-app-view">
              <section
                className="ui-app-hero"
                aria-label={`${selectedApp.name} details`}
              >
                <div
                  className="ui-app-hero-blur ui-app-hero-blur--primary"
                  style={{ background: selectedApp.blurPrimary }}
                  aria-hidden="true"
                />
                <div
                  className="ui-app-hero-blur ui-app-hero-blur--secondary"
                  style={{ background: selectedApp.blurSecondary }}
                  aria-hidden="true"
                />

                <div className="ui-app-hero-top">
                  <div
                    className="ui-app-hero-icon"
                    style={{
                      background: selectedApp.iconBg,
                      color: selectedApp.iconColor
                    }}
                  >
                    {selectedApp.iconSvg}
                  </div>
                  <div>
                    <h1 className="ui-app-hero-title">{selectedApp.name}</h1>
                    <div
                      className="ui-app-hero-publisher"
                      style={{ color: selectedApp.publisherColor }}
                    >
                      {selectedApp.publisher}
                    </div>
                    <div className="ui-app-hero-meta">
                      <span>{selectedApp.category}</span>
                      <span className="ui-app-hero-sep" aria-hidden="true" />
                      <span>{selectedApp.notifications.length} notifications</span>
                      <span className="ui-app-hero-sep" aria-hidden="true" />
                      <span>DYPIU Verified</span>
                    </div>
                  </div>
                </div>

                <p className="ui-app-hero-desc">{selectedApp.summary}</p>

                <div className="ui-app-hero-actions">
                  {selectedApp.url ? (
                    <button
                      type="button"
                      className="ui-app-hero-btn"
                      style={{
                        background: selectedApp.btnBg,
                        color: selectedApp.btnColor
                      }}
                      onClick={() => {
                        if (selectedApp.url) {
                          window.open(selectedApp.url, '_blank', 'noopener,noreferrer');
                        }
                      }}
                    >
                      Open
                    </button>
                  ) : (
                    <button type="button" className="ui-app-hero-btn" disabled>
                      Campus Counter Only
                    </button>
                  )}
                  <button
                    type="button"
                    className="ui-app-hero-ghost"
                    onClick={() => setSelectedAppId(null)}
                  >
                    Back to inbox
                  </button>
                </div>

                <div className="ui-app-hero-note">
                  Signed in with your @dypiu.ac.in institutional account.
                </div>
              </section>

              <section className="ui-app-notifs" aria-label="Related notifications">
                <div
                  className="ui-app-hero-blur ui-app-notifs-blur--primary"
                  style={{ background: selectedApp.blurPrimary }}
                  aria-hidden="true"
                />
                <div
                  className="ui-app-hero-blur ui-app-notifs-blur--secondary"
                  style={{ background: selectedApp.blurSecondary }}
                  aria-hidden="true"
                />
                <div className="ui-app-notifs-header">
                  <h2 className="ui-app-notifs-title">Related notifications</h2>
                  <span className="ui-app-notifs-count">
                    {selectedApp.notifications.length} updates
                  </span>
                </div>
                <div className="ui-app-notifs-list">
                  {selectedApp.notifications.map((notif) => (
                    <article key={notif.id} className="ui-app-notif-card">
                      <div className="ui-app-notif-top">
                        <span className="ui-app-notif-heading">{notif.title}</span>
                        <span className={`ui-app-notif-tag ${notif.urgent ? 'is-urgent' : ''}`}>
                          {notif.tag}
                        </span>
                      </div>
                      <p className="ui-app-notif-body">{notif.body}</p>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          ) : (
            <>
              <section className="ui-detail-area" aria-label="Selected inbox item">
                <div className="ui-detail-meta">{selectedItem.meta}</div>
                <h1 className="ui-detail-title">{selectedItem.title}</h1>
                <p className="ui-detail-body">{selectedItem.body}</p>
                <div className="ui-detail-actions">
                  <button
                    type="button"
                    className="ui-btn-primary"
                    onClick={() => {
                      if (selectedItem.ctaUrl) {
                        window.open(selectedItem.ctaUrl, '_blank', 'noopener,noreferrer');
                      }
                    }}
                  >
                    {selectedItem.ctaLabel}
                  </button>
                  <button
                    type="button"
                    className={`ui-btn-secondary ${isSelectedDone ? 'is-done' : ''}`}
                    onClick={() => toggleDone(selectedItem.id)}
                  >
                    {isSelectedDone ? 'Done ✓' : 'Mark as done'}
                  </button>
                </div>
              </section>

              <section className="ui-lower-strip" aria-label="Today's schedule and celebrations">
                <div>
                  <h2 className="ui-classes-heading">Classes today</h2>
                  <div className="ui-classes-grid">
                    {CLASSES_TODAY.map((cls) => (
                      <div
                        key={cls.time}
                        className={`ui-class-item ${cls.status === 'done' ? 'is-done' : ''}`}
                      >
                        <span
                          className={`ui-class-time ${cls.status === 'now' ? 'is-now' : ''}`}
                        >
                          {cls.time}
                        </span>
                        <span className="ui-class-name">{cls.name}</span>
                        <span className="ui-class-room">{cls.room}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {showBirthdayProp && (
                  <div className="ui-bday-strip">
                    <div>
                      <div className="ui-bday-label">Birthday today</div>
                      <div className="ui-bday-name">Aarav</div>
                      <div className="ui-bday-meta">Computer Science, Year 3</div>
                    </div>
                    <button
                      type="button"
                      className={`ui-btn-secondary ${wished ? 'is-done' : ''}`}
                      onClick={() => setWished(true)}
                    >
                      {wished ? 'Wish sent ✓' : 'Send a wish'}
                    </button>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
          </div>
        </div>

        {/* Right Floating Good Morning / Inbox Panel */}
        <aside className="ui-inbox-panel" aria-label="Inbox">
          <div className="ui-inbox-header">
            <h2 className="ui-greeting">
              {greetingText}, {displayName}
            </h2>
            <p className="ui-date">{formattedDate}</p>
            <div className="ui-tabs" role="tablist" aria-label="Filter inbox">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'todo', label: 'To do' },
                  { id: 'notices', label: 'Notices' },
                  { id: 'events', label: 'Events' }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`ui-tab ${activeTab === tab.id ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ui-inbox-list">
            {INBOX_GROUPS.map((groupName) => {
              const items = filteredItems.filter((item) => item.group === groupName);
              if (items.length === 0) return null;
              return (
                <div key={groupName}>
                  <div className="ui-group-label">{groupName}</div>
                  {items.map((item) => {
                    const isSelected = !selectedApp && item.id === selectedItem.id;
                    const isDone = !!completedIds[item.id];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`ui-inbox-row ${isSelected ? 'is-selected' : ''} ${
                          isDone ? 'is-completed' : ''
                        }`}
                        onClick={() => {
                          setSelectedAppId(null);
                          setSelectedId(item.id);
                        }}
                      >
                        <div>
                          <div className="ui-row-title">{item.title}</div>
                          <div className="ui-row-sub">{item.source}</div>
                        </div>
                        <span className={`ui-row-tag ${item.urgent ? 'is-urgent' : ''}`}>
                          {item.tag}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}

            {filteredItems.length === 0 && (
              <div style={{ padding: '24px', fontSize: '14px', color: '#5B6272' }}>
                No matching items in your inbox.
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* ─── Account CTA Floating Popup (Beside Account Button) ─── */}
      <aside
        className="ui-account-popup"
        data-open={profileOpen ? 'true' : 'false'}
        aria-label="User profile card"
        aria-hidden={!profileOpen}
      >
            <div
              style={{
                background: 'linear-gradient(135deg, #2F3C50 0%, #3A5D8A 100%)',
                color: '#FFFFFF',
                padding: '20px 20px 18px',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: '14px'
              }}
            >
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '50%',
                  background: '#FDB515',
                  color: '#0B2559',
                  fontWeight: 700,
                  fontSize: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '3px solid rgba(255,255,255,0.85)',
                  overflow: 'hidden',
                  flexShrink: 0
                }}
              >
                {user?.avatar && !avatarError ? (
                  <img
                    src={user.avatar}
                    alt={fullName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  userInitial
                )}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <h3
                  style={{
                    margin: 0,
                    fontWeight: 600,
                    fontSize: '19px',
                    lineHeight: 1.2,
                    color: '#FFFFFF',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  {fullName}
                </h3>
                <span
                  style={{
                    display: 'inline-block',
                    marginTop: '4px',
                    padding: '2px 10px',
                    borderRadius: '999px',
                    background: 'rgba(255,255,255,0.18)',
                    color: '#E8F3FC',
                    fontSize: '12px',
                    fontWeight: 600
                  }}
                >
                  {roleName}
                </span>
              </div>
              <button
                onClick={() => setProfileOpen(false)}
                aria-label="Close profile card"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.16)',
                  border: 0,
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  padding: '10px 12px',
                  borderRadius: '14px',
                  background: '#F5F9FF',
                  border: '1px solid #E3EDF8'
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#5B6785',
                    textTransform: 'uppercase',
                    letterSpacing: '0.4px'
                  }}
                >
                  Institutional Email
                </span>
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#232C3B',
                    wordBreak: 'break-all'
                  }}
                >
                  {user?.email || 'sarthak@dypiu.ac.in'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                    padding: '10px 12px',
                    borderRadius: '14px',
                    background: '#F5F9FF',
                    border: '1px solid #E3EDF8'
                  }}
                >
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#5B6785',
                      textTransform: 'uppercase',
                      letterSpacing: '0.4px'
                    }}
                  >
                    Campus ID
                  </span>
                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#232C3B' }}>
                    {user?.collegeId || (user?.email ? user.email.split('@')[0] : 'DYPIU-ID')}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                    padding: '10px 12px',
                    borderRadius: '14px',
                    background: '#F5F9FF',
                    border: '1px solid #E3EDF8'
                  }}
                >
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#5B6785',
                      textTransform: 'uppercase',
                      letterSpacing: '0.4px'
                    }}
                  >
                    Access
                  </span>
                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#232C3B' }}>
                    {user?.yearOrDesignation || roleName}
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  padding: '10px 12px',
                  borderRadius: '14px',
                  background: '#F5F9FF',
                  border: '1px solid #E3EDF8'
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#5B6785',
                    textTransform: 'uppercase',
                    letterSpacing: '0.4px'
                  }}
                >
                  Institution
                </span>
                <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#232C3B' }}>
                  {user?.department || 'D Y Patil International University'}
                </span>
              </div>
            </div>

            <div style={{ padding: '0 20px 18px', display: 'flex', gap: '10px' }}>
              {hasPortalAccess && (
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigate?.('admin');
                  }}
                  style={{
                    flex: 1,
                    height: '40px',
                    borderRadius: '999px',
                    border: '1px solid #D5E2F0',
                    background: '#F8FBFF',
                    color: '#232C3B',
                    fontFamily: 'inherit',
                    fontWeight: 600,
                    fontSize: '13.5px',
                    cursor: 'pointer'
                  }}
                >
                  {portalButtonLabel}
                </button>
              )}
              <button
                onClick={() => {
                  window.location.href = '/logout';
                }}
                style={{
                  flex: 1,
                  height: '40px',
                  borderRadius: '999px',
                  border: 0,
                  background: '#FEE2E2',
                  color: '#9B3B34',
                  fontFamily: 'inherit',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  cursor: 'pointer'
                }}
              >
                Sign Out
              </button>
            </div>
          </aside>

      {/* ─── Messages Chat Modal ─── */}
      <UniOneChatModal
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        userInitial={userInitial}
      />

      {/* ─── Periodic Maya Nudge Bubble ─── */}
      <div
        className="ui-maya-nudge"
        data-visible={mayaNudgeVisible && !assistantOpen && mayaNudgePos ? 'true' : 'false'}
        style={
          mayaNudgePos
            ? { top: `${mayaNudgePos.top}px`, left: `${mayaNudgePos.left}px` }
            : undefined
        }
        role="status"
        aria-live="polite"
      >
        <button
          type="button"
          className="ui-maya-nudge-trigger"
          onClick={() => {
            setMayaNudgeVisible(false);
            setAssistantOpen(true);
          }}
        >
          <span className="ui-maya-nudge-dot" aria-hidden="true" />
          <span className="ui-maya-nudge-text">
            {['May I help you?', 'Need help scheduling?', 'Ask me about your day'][mayaNudgeIndex]}
          </span>
        </button>
        <button
          type="button"
          className="ui-maya-nudge-close"
          aria-label="Dismiss Maya prompt"
          onClick={(e) => {
            e.stopPropagation();
            setMayaNudgeVisible(false);
            setMayaNudgeDismissed(true);
            try {
              window.localStorage.setItem('unione_maya_nudge_dismissed', '1');
            } catch {
              // ignore storage errors
            }
          }}
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* ─── UniOne AI Assistant & Google Calendar Modal ─── */}
      <UniOneAssistantModal
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        userName={displayName}
      />
    </div>
  );
};
