import type { NotificationItem } from '../types';

export type InboxCategory = 'todo' | 'notices' | 'events';
export type InboxGroup = 'Today' | 'This week' | 'Later';

export const INBOX_GROUPS: InboxGroup[] = ['Today', 'This week', 'Later'];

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
  /** Omitted when the item has nothing to open: the full text is already shown
   * in the reading pane, so no action button is rendered. */
  ctaLabel?: string;
  ctaUrl?: string;
  /** Internal portal page to navigate to (used instead of ctaUrl when set). */
  ctaPage?: string;
  /** Sort timestamp (real publish / due date) – not rendered. */
  sortAt: number;
}

/** A row exactly as GET /api/notices returns it (see backend/data/store.js getNotices). */
export interface FeedNotice {
  id: string | number;
  title: string;
  content?: string | null;
  category?: string | null;
  audience?: string | null;
  priority?: string | null;
  status?: string | null;
  author?: string | null;
  publishAt?: string | null;
  expiresAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

const DAY_MS = 86_400_000;
const WEEK_DAYS = 7;
const MAX_FEED_ITEMS = 60;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const EVENT_WORDS = [
  'workshop', 'seminar', 'webinar', 'guest lecture', 'guest talk', 'fest', 'cultural',
  'hackathon', 'competition', 'tournament', 'sports meet', 'orientation', 'convocation',
  'ceremony', 'expo', 'summit', 'showcase', 'awareness session', 'training session'
];

const toDateValue = (value?: string | null): number | null => {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
};

const startOfDay = (time: number) => {
  const d = new Date(time);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** Whole calendar days between today and the given date (negative = in the past). */
const dayGap = (time: number) => Math.round((startOfDay(time) - startOfDay(Date.now())) / DAY_MS);

const groupFor = (time: number | null): InboxGroup => {
  if (time === null) return 'Later';
  const gap = dayGap(time);
  if (gap === 0) return 'Today';
  // Anything from the last week or the week ahead, past or future.
  if (gap >= -WEEK_DAYS && gap <= WEEK_DAYS) return 'This week';
  return 'Later';
};

const dateTag = (time: number) => {
  const gap = dayGap(time);
  const d = new Date(time);
  if (gap === 0) return 'Today';
  if (gap === 1) return 'Tomorrow';
  if (gap === -1) return 'Yesterday';
  if (gap > 1 && gap < WEEK_DAYS) return `${WEEKDAYS[d.getDay()]} ${d.getDate()}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

/** "New" for anything under a day old, otherwise its date – keeps the row tag short. */
const ageTag = (time: number) => (Date.now() - time < DAY_MS ? 'New' : dateTag(time));

const longDate = (time: number) => {
  const d = new Date(time);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const isHighPriority = (priority?: string | null) =>
  /^(high|urgent|critical)$/i.test((priority ?? '').trim());

const looksLikeEvent = (text: string) => EVENT_WORDS.some((word) => text.includes(word));

const normaliseTitle = (title: string) => title.trim().toLowerCase();

/** Where a bell notification came from – used as the row's source line. */
const NOTIFICATION_SOURCE: Record<string, string> = {
  Notice: 'Notice Board',
  Urgent: 'Urgent alert',
  Info: 'University announcement',
  System: 'UniOne update',
  Academic: 'Academic update',
  Examination: 'Examination update',
  Event: 'Campus event',
  Achievement: 'Student achievement'
};

/** "New Notice: <title>" rows are created by the backend whenever a notice is
 * published (backend/data/store.js createNotice), so their real title is the
 * part after the prefix. */
const AUTO_NOTICE_PREFIX = /^new notice:\s*/i;

/** Every row that comes off the notice board — a live notice or the alert a
 * notice generated — carries this source. The publisher's own name is not shown
 * to students; it stays on the record (`author`) for the publisher portal. */
const NOTICE_SOURCE = 'Notice Board';

const kindLabel = (category: InboxCategory) =>
  category === 'todo' ? 'Deadline' : category === 'events' ? 'Event' : 'Notice';

const noticeToItem = (notice: FeedNotice): InboxItem => {
  const dueAt = toDateValue(notice.expiresAt);
  const publishedAt =
    toDateValue(notice.publishAt) ?? toDateValue(notice.createdAt) ?? toDateValue(notice.updatedAt);
  const stamp = publishedAt ?? Date.now();
  // A notice that still has to be acted on (expiry in the future) is a to-do.
  const activeDueAt = dueAt !== null && startOfDay(dueAt) >= startOfDay(Date.now()) ? dueAt : null;

  const haystack = `${notice.title} ${notice.content ?? ''}`.toLowerCase();
  const urgent =
    isHighPriority(notice.priority) || /^urgent$/i.test((notice.category ?? '').trim());
  const category: InboxCategory = activeDueAt !== null
    ? 'todo'
    : looksLikeEvent(haystack)
      ? 'events'
      : 'notices';
  // The notice board is the source, not the person who published it: a notice
  // the admin publishes under their own login must not print that name on every
  // student's dashboard.
  const source = NOTICE_SOURCE;
  const sortAt = activeDueAt ?? stamp;

  return {
    id: `notice-${notice.id}`,
    title: notice.title.trim(),
    source,
    tag: activeDueAt !== null ? dateTag(activeDueAt) : ageTag(stamp),
    urgent,
    category,
    group: groupFor(sortAt),
    meta: `${source} · ${kindLabel(category)} · ${activeDueAt !== null ? `due ${longDate(activeDueAt)}` : longDate(stamp)}`,
    // The notice's own text is shown in the reading pane, so a notice row needs
    // no link of its own.
    body: (notice.content ?? '').trim() || 'No further details were published with this notice.',
    sortAt
  };
};

/** Screens that no longer exist. Old rows in the database still point at them,
 * so their links are dropped instead of turned into a dead navigation. */
const RETIRED_LINK_PAGES = ['notifications', 'notices'];

const pageLabel = (page: string) =>
  page.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

/**
 * The action on an alert row. Only a link that actually opens something gets a
 * button: an external URL opens in a new tab, a portal path goes to that page.
 * An alert with no link (or a link to a retired screen) gets no CTA — the whole
 * message is already in the reading pane, and the former "View notifications"
 * button led to the retired notifications screen.
 */
export const notificationCta = (linkUrl?: string): Pick<InboxItem, 'ctaLabel' | 'ctaUrl' | 'ctaPage'> => {
  const link = (linkUrl ?? '').trim();
  if (/^https?:\/\//i.test(link)) return { ctaLabel: 'Open link', ctaUrl: link };
  if (!link.startsWith('/')) return {};
  const page = link.replace(/^\/+/, '').split('/')[0];
  if (!page || RETIRED_LINK_PAGES.includes(page)) return {};
  return { ctaLabel: `Open ${pageLabel(page)}`, ctaPage: page };
};

const notificationToItem = (notification: NotificationItem): InboxItem => {
  const stamp = toDateValue(notification.createdAt) ?? Date.now();
  const isAutoNotice = AUTO_NOTICE_PREFIX.test(notification.title);
  const title = notification.title.replace(AUTO_NOTICE_PREFIX, '').trim() || notification.title.trim();
  const haystack = `${title} ${notification.message}`.toLowerCase();
  const category: InboxCategory = notification.category === 'Event' || looksLikeEvent(haystack)
    ? 'events'
    : 'notices';
  const urgent = notification.category === 'Urgent';
  const source = isAutoNotice
    ? NOTICE_SOURCE
    : NOTIFICATION_SOURCE[notification.category] ?? notification.category;
  const cta = notificationCta(notification.linkUrl);

  return {
    id: `notif-${notification.id}`,
    title,
    source,
    tag: ageTag(stamp),
    urgent,
    category,
    group: groupFor(stamp),
    meta: `${source} · ${kindLabel(category)} · ${longDate(stamp)}`,
    body: (notification.message ?? '').trim() || 'No further details were published with this alert.',
    ctaLabel: cta.ctaLabel,
    ctaUrl: cta.ctaUrl,
    ctaPage: cta.ctaPage,
    sortAt: stamp
  };
};

/** An alert row the portal wrote for a notice, not one an admin typed in the
 * Notifications screen: the backend either links it to the notice by id
 * (`source_id`) or writes "New Notice:" into its title. */
const isNoticeAlert = (notification: NotificationItem) =>
  Boolean(notification.sourceId) || AUTO_NOTICE_PREFIX.test(notification.title);

/** The title of the notice this alert was generated from. */
const alertNoticeTitle = (notification: NotificationItem) =>
  notification.title.replace(AUTO_NOTICE_PREFIX, '').trim().toLowerCase();

/**
 * A notice generates one alert; the notice itself is the row a student reads.
 * So an alert is dropped when the notice behind it is not on screen any more —
 * it was deleted, withdrawn or has expired. The same notice list the inbox is
 * built from decides this, which is why an alert cannot outlive its notice here
 * even when the old backend build leaves the alert row in the database.
 *
 * With no notice list yet (still loading) every row is kept: hiding alerts for
 * notices that are still live would be the worse mistake.
 */
export const dropStaleNoticeAlerts = (
  notifications: NotificationItem[] = [],
  notices: FeedNotice[] = []
): NotificationItem[] => {
  if (!Array.isArray(notifications) || !notifications.length) return [];
  if (!Array.isArray(notices) || !notices.length) return notifications;

  const liveNoticeIds = new Set(notices.map((notice) => String(notice.id)));
  const liveNoticeTitles = new Set(notices.map((notice) => normaliseTitle(notice.title ?? '')));

  return notifications.filter((notification) => {
    if (!notification || typeof notification.title !== 'string') return true;
    if (!isNoticeAlert(notification)) return true;
    if (notification.sourceId) return liveNoticeIds.has(notification.sourceId);
    return liveNoticeTitles.has(alertNoticeTitle(notification));
  });
};

/**
 * Builds the dashboard inbox from live portal data only: published notices
 * (GET /api/notices) and the same notifications the bell shows
 * (GET /api/notifications). Nothing here is hard-coded demo content.
 */
export const buildInboxItems = (
  notices: FeedNotice[] = [],
  notifications: NotificationItem[] = []
): InboxItem[] => {
  const items: InboxItem[] = [];
  const seenTitles = new Set<string>();

  notices
    // GET /api/notices already returns only published, unexpired notices; this
    // guard keeps a draft or archived row out of the inbox if the filter changes.
    .filter((notice) => notice && typeof notice.title === 'string' && notice.title.trim())
    .filter((notice) => !notice.status || notice.status.trim().toLowerCase() === 'published')
    .forEach((notice) => {
      const item = noticeToItem(notice);
      const key = normaliseTitle(item.title);
      if (seenTitles.has(key)) return;
      seenTitles.add(key);
      items.push(item);
    });

  notifications
    .filter((notification) => notification && typeof notification.title === 'string' && notification.title.trim())
    .forEach((notification) => {
      const item = notificationToItem(notification);
      const key = normaliseTitle(item.title);
      if (seenTitles.has(key)) return;
      seenTitles.add(key);
      items.push(item);
    });

  return items
    .sort((a, b) => Number(Boolean(b.urgent)) - Number(Boolean(a.urgent)) || b.sortAt - a.sortAt)
    .slice(0, MAX_FEED_ITEMS);
};
