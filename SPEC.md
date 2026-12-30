# SPEC — Messages section: real messaging with a Google Chat provider

## 0. Read this first: what Google Chat can and cannot do here

| Want | Possible? | Why |
|---|---|---|
| Show `chat.google.com` inside our Messages panel (iframe) | **No** | Google returns `X-Frame-Options: SAMEORIGIN` / CSP `frame-ancestors 'self'`; the browser refuses. There is no official embeddable Chat widget. |
| Our Messages UI, messages relayed to/from Google Chat Spaces | **Yes, but blocked on the college's Google Workspace admin** | Needs a Google Cloud project, a Chat app (bot) installed in the `dypiu` Workspace domain, and — for the bot to act inside Spaces — a service account plus domain-wide delegation, which only a Workspace super-admin can grant. |
| Same, without any admin | **Demo only** | A Chat app can be deployed as "trusted tester", so personal Gmail accounts can install it without an admin. A managed college domain can still block third-party app installs by policy, and only the listed testers can use it. Not a campus-wide option. |
| Students message each other 1:1 through Google Chat from our UI | **No** | A Chat app is a member of Spaces, not of other people's DMs. Bridged 1:1 chats become "each person talks to the bot". |
| Messages appear as the student, not as a bot | **Not with a bot** | App-created messages always show the app as sender. User-credential calls for the Chat API exist for some methods, but they need OAuth consent for `chat.*` scopes, and in a managed college domain that consent is an admin decision too. |
| One-click handoff: our list, opening Google Chat in a new tab | **Yes, no admin needed** | Ordinary links / Space invite links. |

Because the chosen answers were "Google Chat API bridge" **and** "Google accounts, no admin access", the bridge cannot be switched on today. This spec therefore keeps the exact same Messages interface and puts a **provider adapter** underneath it, so `local` (our backend) works now and `googlechat` becomes a config change the day IT approves the app.

Phases: **P1** real chat on our own backend behind the adapter (no Google, no admin). **P2** link handoff to Google Chat per conversation. **P3** the Google Chat bridge, only after the approvals in §9.

## 1. Overview and users

The Messages panel in the UniOne dashboard (`src/components/UniOneChatModal.tsx`) is today a front-end mock: hardcoded contacts, hardcoded messages, a fake auto-reply after 1.2 s, and footer copy "Chats sync with Microsoft Teams". This work replaces the data layer only. Nothing about the look moves.

Users: students (default), faculty and staff (same UI, they just appear in the directory), and admin staff who post to announcement groups. All of them are already signed in through Keycloak (`/api/me`), so the sender identity is never typed by hand.

## 2. Page sections and layout (unchanged, restated so nothing drifts)

`section.chat-win`, two panes side by side; on phones the conversation is a slide-over of the list (`.pane` class + `.back-btn`, already in the CSS).

- **Left pane `.chat-list`, fixed 360 px on desktop (~30 % of a 1200 px panel), min 0 flex for the conversation.** Inside, top to bottom: identity bar with the user's initial and the word "Messages" and the close button (48 px tall content, navy `#0B2559`); search field (44 px, pill); the three filter chips All / People / Groups (34 px pills); the scrolling thread list; a one-line footer note.
- **Right pane `.chat-pane`, takes the remaining ~70 %.** Header 68 px: back button, 44 px avatar, name and role. Body scrolls, column-reverse, bubbles max-width 78 %, "Today" chip centred. Composer pinned at the bottom: 46 px pill input plus a 46 px round send button.
- Conversation rows: 46 px avatar, name + preview on one flexible column, time + unread badge right-aligned.
- Panel max height stays `calc(100vh - header)`, never a fixed px height on any text block.

Only the footer note changes: from "Chats sync with Microsoft Teams" to a provider-honest line driven by config — live: "Live chat · UniOne", demo: "Demo data — not connected to a real chat system", googlechat: "Relayed through Google Chat · sent messages appear from the assistant".

## 3. Colour palette (the five in use today; no new colours)

| Role | Hex |
|---|---|
| Ink / navy headings, identity bar | `#0B2559` |
| Primary action, unread badge, active chip | `#0074B8` |
| Marigold accent (user avatar) | `#FDB515` |
| Alert / send-failed, mention dot | `#D9531E` |
| Self bubble | `#CFEAFB` |
| Surfaces and hairlines | `#FFFFFF`, `#F3F6FB`, `#E8F3FB`, `#E3E9F3`, `#EEF2F8` |
| Text | `#14213D` body, `#5B6785` secondary |

Contrast checks: `#5B6785` on `#F3F6FB` ≈ 4.8:1 (ok for 15 px body, not used below 13 px); `#FFFFFF` on `#0074B8` ≈ 4.6:1 (button label is 14 px bold, ok).

## 4. Typography

Heading font `'Fredoka'` (avatar initials, "Messages"), body `'Inter'` inherited from the dashboard. Sizes as today: panel title 22 px, row name 15 px/800, preview 14 px, bubble 15 px with 1.45 line-height, timestamps 11–12 px, composer 15 px. New strings (error, empty, retry) use the same 13–15 px sizes — no new weights.

## 5. Components and states

- **Thread list row** — default, hover (`#F3F6FB`), selected (`#E8F3FB`), unread (blue count badge, name weight 800), loading (three grey skeleton rows, no spinners in a list).
- **Search** — typing filters name and role; **empty**: "No one found. Try another name." (existing string); clears with Escape.
- **Filter chips** — selected `#0074B8`/white, unselected `#E8F3FB`/`#0B5E94`, focus ring 2 px `#0074B8` offset 2 px.
- **Conversation body** — loading (skeleton bubbles), empty new thread ("Say hello to start the conversation."), older-history "Load earlier messages" button at the top, send-failed bubble (red `#D9531E` left border + "Not delivered · Retry" text button), incoming-while-closed (badge increments on the header Messages button).
- **Composer** — normal, disabled while a thread is read-only (`"This conversation is read-only."`), over-long text (input is one line; the send button turns enabled only for non-blank), send-in-flight (send button 60 % opacity, no second send), offline banner "You appear to be offline. Messages will be sent when you reconnect." with the draft kept.
- **Stream status** — if the live connection drops we show one line above the composer: "Trying to reconnect…", and it stops after 5 failed attempts with "Reload to reconnect."
- Every button is a real `<button>`, every field has a label (visible or `aria-label` as today), focus visible on all four interactive groups.

## 6. Behaviour and data

**Adapter** — one module the UI talks to, so the provider is a config value:

```ts
interface ChatProvider {
  id: 'local' | 'googlechat' | 'mock'
  listThreads(): Promise<Thread[]>
  history(threadId, { before, limit }): Promise<Message[]>
  send(threadId, text, clientRef): Promise<Message>
  subscribe(onEvent): () => void      // returns an unsubscribe
}
```

`mock` = today's arrays, kept as the storybook/offline mode and clearly labelled as demo in the footer. `local` = our backend (P1). `googlechat` = the bridge (P3), same four calls, implemented server-side.

**Backend routes** (new section in `backend/server.js`, all `requireAuth`, matching the existing style):

| Route | Purpose |
|---|---|
| `GET /api/chat/threads` | threads for the caller: id, kind people/group, title, subtitle, avatar colour/initial, last message preview + time, unread count |
| `GET /api/chat/threads/:id/messages?before=<id>&limit=30` | page of history, newest first |
| `POST /api/chat/threads/:id/messages` | body `{ text, clientRef }`; 201 with the stored message (server timestamp, sender from the session) |
| `POST /api/chat/threads` | body `{ participantIds[], title? }` → create or return the existing DM/group |
| `GET /api/chat/stream` | `text/event-stream`; `message`, `read`, `thread` events. Redis `SUBSCRIBE chat:<tenant>` fans out across instances |
| `POST /api/chat/threads/:id/read` | clears unread for the caller |

**Tables** (new migration in `backend/db`, `pg`):

```
chat_thread   (id, kind 'dm'|'group', title, created_by, created_at)
chat_member   (thread_id, user_id, role, last_read_message_id, UNIQUE(thread_id,user_id))
chat_message  (id bigserial, thread_id, sender_id, text, client_ref, provider,
               provider_id, status 'sent'|'failed', created_at, UNIQUE(thread_id, client_ref))
```

`client_ref` (uuid from the browser) makes a retry idempotent, so a double-send on reconnect cannot post twice. `provider`/`provider_id` stay NULL in P1 and carry the Google `spaces/xxx/messages/yyyy` name in P3, so a thread can be linked to a Space without a schema change.

**Identity** — sender id comes from the Keycloak session only (`req.user`), never from the request body. Group membership is read from the same directory that already feeds `/api/me`; the sample contacts (Dean Ananya Sharma, Prof. Rahul Deshmukh, Ms. Priya Nair, Dr. Vikram Patil, Prof. Sneha Kulkarni, "Computer Science, Year 3", "Hostel announcements") stay as the seeded demo directory until real staff accounts exist, and the footer says "demo" while any of them is synthetic.

**Live delivery** — `POST` writes the row, `PUBLISH chat:<tenant>` the message id; the SSE handler pushes it to every open tab of a member. No polling loop.

**P2 handoff** — a thread carries an optional `external { label, url }`; when present the conversation header shows a small "Open in Google Chat" ghost button that opens in a new tab with `rel="noopener"`. Nothing else changes, and it works with no Google approval.

## 7. Edge cases

Unauthenticated or expired session → panel shows "Your session expired. Sign in again." with a link to `/login`, and never a blank list. A thread the caller was removed from → 404 → row removed and a toast. Two people post at the same time → order is server `bigserial`, so both tabs agree. Message text is plain text only: no HTML rendering (React already escapes it), 2000-character cap, over-cap shows "Message is too long (max 2000 characters)" instead of truncating silently. Empty group, deleted user, self-DM attempt, and search with only whitespace are all covered by tests in `backend/tests/`. Rate limit 20 messages/minute/user, and the composer shows "Slow down a moment" rather than a raw 429. SSE proxies: `X-Accel-Buffering: no`, 15 s heartbeat comment, and the browser reconnects with `Last-Event-ID`. A Google relay that fails (token revoked, Space deleted) sets the thread `read-only`, logs the reason, and falls back to local so students never lose the conversation.

## 8. Acceptance checklist

1. The Messages panel looks identical to now: same two-pane split, same header, chips, rows, bubbles, composer, phone slide-over.
2. Messages I send survive a reload and appear in a second browser signed in as the other participant, without a refresh, within ~2 s.
3. Unread badges and the header count match what is actually unread, and clearing happens only when the thread is open and focused.
4. Nothing in the UI lets me send as another person; `curl` with a spoofed `sender` field is ignored.
5. Footer copy states the truth for the active provider, and no string says "Microsoft Teams" anywhere.
6. `npm run lint` and `npm run build` pass; the new backend tests pass; no full-suite work outside chat is touched.
7. Offline: draft survives, banner shows, message sends on reconnect exactly once.
8. Keyboard: Tab reaches search → chips → rows → composer → send; Escape closes the panel; focus returns to the Messages button.
9. `googlechat` provider is behind config `CHAT_PROVIDER` and defaults to `local`; with no credentials set, the app behaves exactly as in 1–8.

## 9. What the college IT admin must approve for P3 (hand this list to them)

1. Install our Google Chat app into the Workspace domain (or allow the OAuth client for user-credential access) — Chat API enabled in the Google Cloud project that owns the app.
2. A service account plus **domain-wide delegation** for scopes `chat.spaces`, `chat.messages`, `chat.members` (read-only variants where the feature allows) to that service account.
3. Outbound HTTPS reachability from Google to `POST /api/integrations/googlechat/webhook` on our public ingress, and permission to attach a Cloud Pub/Sub push subscription to it.
4. A decision on how bot-relayed messages are labelled, since they cannot show the student as sender, and agreement that campus 1:1 chats live in Spaces the bot is a member of.
5. Their policy on third-party app installs for student accounts (if installs are blocked, only staff can use the bridge).

Until 1 and 2 exist, `CHAT_PROVIDER=googlechat` must stay off; the code path will be present but disabled, and the UI will never claim to be connected to Google Chat.

---

## 10. Retiring the "Notifications & Alerts" screen (2026-12-30)

**Overview.** The standalone *Notifications & Alerts* page (`/notifications`, tabs All / Unread /
Academic / Campus & Admin, "Mark all read", "Dashboard") is gone. It duplicated the dashboard
inbox, which since the last session is built from the live feed (`buildInboxItems()`: published
notices from `GET /api/notices` + the same alerts the bell shows from `GET /api/notifications`).
One surface, one source of truth. Nothing else about the intranet's look or content changes.

**Kept on purpose (not part of that screen):** the bell dropdown in the header and on the
dashboard, the dashboard inbox and its reading pane, `GET /api/notifications`, and the admin
portal's *Notifications* tab — that tab is how an admin publishes the alerts the bell and the
inbox read, so removing it would silently kill a working feature.

**Every entry point that used to reach the page, and where it now lands:**

| Entry point | Was | Now |
| --- | --- | --- |
| Bell dropdown footer "View all notifications →" (header) | `/notifications` | link removed; the dropdown lists **all** unread+read alerts of the current role, scrollable, so nothing becomes unreachable |
| Alert detail popup footer "View all notifications →" (header) | `/notifications` | link removed; popup already shows the full message, "Close" stays |
| Dashboard inbox row CTA for an alert with no real link | `ctaPage: 'notifications'` | no CTA at all (row is already the alert, reading pane shows it); "Mark as done" stays |
| Dashboard inbox row CTA for an alert linking to a portal page | `View notifications` | labelled for that page ("Open Uni Policies", "Open Applications", …) |
| Alert row linking to `/notices` (legacy rows in the DB) | `/notifications` | no CTA (the notice text is already in the reading pane) |
| `#/notifications`, `/notifications`, `/notices` typed or bookmarked | blank screen | dashboard, and the address bar is rewritten to `/` so refresh and Back stay sane |
| Bell "View all" in the unused legacy `TopNavbar` / `ReferenceDashboard` | `/notifications` | dashboard (those files are imported by nothing; left in place, no dead link) |

**Redirection defects the same scan found, fixed in the same pass:**
1. `onNavigate('profile')` — header "My Profile", mobile menu "Edit Profile" (×2) — set the nav to a
   page that no layout rendered, leaving the content area **empty**. Now lands on the dashboard with
   its account card open.
2. `handleNavigate(app.id)` for an application whose URL is relative (header of the apps grid) set an
   arbitrary nav value — also an empty content area. Now any nav value with no page renders the
   existing "This area is ready to connect to its university service" placeholder with its own title,
   instead of a blank panel.
3. Unknown/legacy paths keep resolving to the dashboard, and known pages (`/privacy-policy`,
   `/terms-and-conditions`, `/contact`, `/help`) keep their own URLs on reload.

**Also in this pass:** the legacy bell panel (`NotificationPanel.tsx`) lost its
"View all notifications →" button and its `onViewAll` prop — it already lists every alert for
the role, so nothing was lost — and the header bell now receives only the alerts addressed to the
active role, so its badge count and its list can no longer disagree.

The header bell also stopped inventing content: it used to fall back to a hardcoded
"Welcome to DYPIU UniOne Intranet" row and a badge of 3 whenever the live list was empty. It now
renders exactly what the server returns for the active role, shows "You're all caught up" when
there is nothing, and hides **Mark read** when nothing is unread. (The real welcome alert is seeded
server-side in `backend/db/index.js`, so nothing was lost — that copy was in addition to it.)

On the home page, **Upcoming Events → Show all** also stopped pointing at a page that does not
exist (`events`, which rendered the placeholder); it now opens the section's own full event list, the
same way **Notice Board → View all** already behaved.

**Not touched:** `NotificationItem` type, backend routes and the
notification-cascade tests from the last session, notice publishing, the dock, the sidebar, footer
links (`support` / `dashboard` / `privacy` / `terms` — all resolve to real pages).

**Acceptance checklist.**
1. No file in `src/` contains `NotificationsPage` or a `notifications` navigation target, and no
   component renders a "Notifications & Alerts" heading (the only remaining mention of that name is
   the comment on `RETIRED_PAGES` in `MainApp.tsx`, which exists to redirect it); `/notifications`
   renders the dashboard with `/` in the address bar.
2. Every `onNavigate(...)`/`handleNavigate(...)` value in the codebase resolves to a rendered page,
   a placeholder or the admin portal — no value renders an empty content area.
3. The header bell still shows every alert for my role (badge count = unread in that same list) and
   still marks them read; with no alerts for the role it says "You're all caught up" and shows no
   badge, no fake row and no Mark read button.
4. The dashboard inbox still lists live notices + alerts; rows with no destination show only
   "Mark as done"; rows pointing at a real page show that page's name.
5. Admin portal can still publish an alert and it appears in the bell and the inbox.
6. `npx tsc -b` and `npx oxlint` exit clean; no new test files.

## 11. Going Back must not cost the password (2026-12-30)

**Reported:** pressing Back from a running session lands on Keycloak's form with *"Please
re-authenticate to continue."* and the email already filled in.

**Cause:** `GET /login` sent `prompt: "login"` on *every* request, which tells Keycloak to ignore its
own SSO session and ask for credentials again. The `?reauth=1` that the "Sign in again" button adds
was never read, so a silent sign-in and a forced one looked identical to Keycloak. The site redirects
to Keycloak at all because the portal keeps no passwords: `requireAuth` answers 401 without the
session cookie and `<LoginPage />` starts the OIDC flow.

**Changes**
- `backend/server.js` (`/login`): `prompt=login` only when `?reauth=1`; otherwise **no** `prompt`, so
  Keycloak signs a returning user in silently and a first visit still gets the form. `prompt=none` is
  deliberately not used — with no Keycloak session it answers `error=login_required` to the callback
  instead of a form, which would break the very first sign-in.
- `MainApp.tsx`: `/api/me` failures are separated. No HTTP answer (fetch rejected) is a connection
  problem → "The intranet is not answering" card with **Try again**, session state untouched. An HTTP
  answer carrying no session is still the normal sign-in path.
- `MainApp.tsx`: the Back button of the signed-out Privacy / Terms / Help pages goes to `/` (the
  portal entry) instead of naming `/login`. The signed-in versions already went to the dashboard.

**Kept as it was:** the absolute-session cap and `/signed-out`; "Sign in again", which still sends
`?reauth=1` and still asks for fresh credentials; `/logout`, which still ends the Keycloak session
with `id_token_hint`; the admin API's 401 → `/login` (quiet now); `kc_idp_hint=google`; state, nonce
and PKCE on every attempt.

**Acceptance**
1. Sign in, then let the portal cookie lapse (or flush the Redis session), press Back → the portal
   returns without asking the password.
2. First visit in a fresh browser → Keycloak's login form, not an error page.
3. Sign out → "Sign in again" → Keycloak asks for the password again.
4. Stop the backend and reload → the retry card, not Keycloak; start it again and press Try again.
5. `node --check backend/server.js`, `npx tsc -b` and `npx oxlint` exit clean; no new test files.

## 12. A deleted notice must vanish from the bell, the same minute (2026-12-30)

**Reported:** notices deleted in Notice Management are still listed on the dashboard — the
"Notifications" panel and the "Today" inbox both keep showing *New Notice: testing testing* and
*New Notice: test*, while the admin list has only the two seeded notices.

**Cause.** What the dashboard shows is a row in `notifications`, not the notice itself. Deleting a
notice deletes its own row and *should* delete the alert it generated, but the cleanup introduced at
16:01 today matches only rows written by that same build:
- `removeNoticeNotifications()` required `type = 'notice'` **and** (`source_id = <notice>` **or** an
  exact title match); `removeOrphanedNoticeNotifications()` at startup required `type = 'notice'` too.
- Alerts generated before 16:01 have `source_id IS NULL` (the column linkage arrived with that
  commit). Deletions performed in that window — including these two test notices — matched nothing,
  and the startup sweep only runs at boot, so on a server that has not restarted the rows are
  permanent.
- Two further holes on the same path: renaming a notice older than the linkage leaves its alert on
  the old title, so the later delete (which matches the *current* title) misses it; and re-publishing
  after a withdrawal that an older build failed to clean up adds a second identical alert.

**Changes**
- `backend/db/index.js` — `removeOrphanedNoticeNotifications()` no longer filters on `type`: a row is
  an orphan when the notice behind `source_id` is gone, or (rows predating `source_id`) when no notice
  carries the title the alert was generated from. Now exported, and it uses the shared `query()`
  helper.
- `backend/data/store.js` — `removeNoticeNotifications()` and `syncNoticeNotification()` dropped the
  same `type = 'notice'` gate. `syncNoticeNotification(notice, previousTitle)` finds a legacy alert by
  its old title and back-fills `source_id` (`COALESCE`), so one edit moves it onto id matching for
  good. Re-publishing clears leftovers before creating the alert, so a notice never has two.
  `getNotifications()` now returns `source_id` as `sourceId`.
- `backend/server.js` — `GET /api/notifications` calls `sweepStaleNoticeAlerts()` first: the orphan
  sweep runs on the way to the screen that shows them, throttled to once a minute. This is what makes
  already-orphaned rows disappear when this build deploys, with no restart and no one running SQL.

**Kept as it was:** the notice table and its delete route; the "New Notice: <title>" wording and its
one-wording helper; the auto-alert on publish, on re-publish and its removal on withdraw; audience
filtering and `LIMIT 100` on the feed; the admin Notifications screen, which is the manual way to
clear one row right now.

**Acceptance**
1. Publish a test notice → it appears in the bell. Delete it in Notice Management → reload the
   dashboard → gone from the panel, the bell count and the notifications page.
2. Publish, rename while published, delete → no leftover alert (the rename re-linked it).
3. Withdraw, re-publish → exactly one alert, not two.
4. On the deployed server, the two surviving *New Notice: test* / *New Notice: testing testing* rows
   disappear on the next dashboard load after this build is live (or immediately, from the admin
   Notifications screen).
5. `node tests/adminApi.test.js`, `node --check` on the three files and `npx oxlint` exit clean.
   Not verified by me: the sweep `DELETE` itself — it needs the real PostgreSQL, which is not
   reachable from this machine (`pg` was not installed under `backend/`; installed now).

## 13. A notice must never print the publisher's name, and its leftover alert must not stay (2026-12-30)

**Symptom (student's screenshots)** A fresh notice showed the publisher's own name under the title. After
deleting it, the row stayed — now labelled "Notice Board" — and older deleted notices were still listed.

**Cause** The inbox takes rows from two lists: live notices (`GET /api/notices`) and alerts
(`GET /api/notifications`). While a notice is live, its own row wins the title dedup and its source line came
from `notice.author`, which `createNotice()` defaulted to the signed-in admin's name — so the publisher's name
appeared on students' dashboards. On delete, the notice row vanished but the alert row it had generated stayed
in the database (backend build older than §12 — nothing in CI deploys `backend/`), and the alert then took over
the same row with its own "Notice Board" source. That is why one row changed label instead of disappearing.

**Changes**
- `src/utils/inboxFeed.ts` — every notice-board row now carries the source **"Notice Board"** (`NOTICE_SOURCE`)
  instead of `notice.author`. New `dropStaleNoticeAlerts(notifications, notices)` drops an alert the portal
  generated for a notice (`source_id`, or a "New Notice:" title) when that notice is not in the live notice
  list — deleted, withdrawn or expired. While the notice is live its own row is the row, so nothing is hidden.
  With the notices list still loading, every alert is kept.
- `src/utils/notifications.ts`, `src/types/index.ts` — `sourceId` is carried through the normaliser so an alert
  can be matched to its notice by id instead of by title.
- `src/components/MainApp.tsx` — `liveNotifications` = `dropStaleNoticeAlerts(notifications, notices)` now feeds
  the bell list, the bell badge count and the dashboard inbox, so all three agree.
- `backend/data/store.js` — `createNotice()` defaults `author` to "University Administration" instead of the
  publisher's session name (the name is still recorded in the audit log).

**Kept as it was:** the inbox layout, tabs and grouping; the dedup by title; the notice `author` column and the
"Issued by …" line on the Notice Board card; every alert an admin types in the Notifications screen; the §12
delete/re-publish/sweep logic in the backend, unchanged.

**Acceptance**
1. Publish a notice → one row under "Today" with **Notice Board** under the title, not the publisher's name. ✔
2. Delete it → the row is gone from the inbox, the bell list and the badge count, on the next load (works even
   while the deployed backend is still the older build). ✔
3. Rows from notices deleted long ago disappear too, as long as they were generated with a "New Notice:" title
   or a `source_id`. Older rows with neither cannot be told apart from an admin-typed announcement — clear
   those from the admin Notifications screen.
4. `node tests/adminApi.test.js`, `npx tsc -b` and `npx oxlint` on the touched files exit clean.
   Not verified by me: anything against the real PostgreSQL (unreachable from this machine).

## 14. Notices to a selected year or branch, from the Google Workspace OU (2026-12-31)

**Goal.** An admin publishing a notice can additionally pick "3rd year" and/or "CSE", and only students in
that year/branch see it. Role targeting (All / Students / Staff) is unchanged and stays the first filter.

**Who is affected.** Students (they see fewer notices), staff (never affected — staff OUs carry no year),
publishers (two new optional fields), admins (see everything, as today).

### Where year and branch come from

`infra/keycloak/directory-role-service/server.js` already reads `user.orgUnitPath` from the Google Admin SDK
at every login (line 265) and returns it from `POST /resolve` (line 279), then flattens it to
student/staff (lines 47-67). Nothing downstream ever sees the path.

**Decision — no identity-layer changes.** Instead of rebuilding the Keycloak authenticator jar, adding a
user attribute, a protocol mapper and realm roles, the intranet backend calls the *already deployed*
`POST /resolve` once at login with the internal `DIRECTORY_LOOKUP_TOKEN` and keeps the result. That needs
**no new Google scope** (`/resolve` runs on `admin.directory.user.readonly`, already delegated), no Keycloak
restart and no Java build. If the lookup fails, login still succeeds and the user simply has no year/branch.

### Naming is configuration, never code

I do not know the college's OU names and will not guess them. `backend/noticeAudience.js` turns any path
into `{year, branch, batch}` with a documented heuristic, and every rule can be overridden by env, so the
real OU dump tunes config, not code:

| Input segment | Becomes |
| --- | --- |
| `Year 3`, `Y3`, `3rd Year`, `Sem 5`, `III` | `year = "Y3"` |
| `2023`, `Batch 2023`, `2023-27` | `batch = "2023"`; also `year` when `CURRENT_ACAD_YEAR` is set |
| `CSE`, `AIML`, `Mechanical`, `ECE` … (the deepest segment that is none of the above, and not a container word such as `Students`, `Faculty`, `BTech`, `UG`, `School`, `Department`) | `branch` |
| `/Students` only (flat OU) | `year = null`, `branch = null` — no targeting possible, see edge cases |

Env: `DIRECTORY_ROLE_SERVICE_URL`, `DIRECTORY_LOOKUP_TOKEN`, `CURRENT_ACAD_YEAR`, `OU_YEAR_MAP`,
`OU_BRANCH_MAP` (JSON aliases that fold `CS`→`CSE` etc.), `OU_STOP_WORDS`. Defaults work for the common
`/Students/<degree>/<branch>/<year>` shape.

### Data

`notices` keeps `audience` exactly as it is and gains two optional arrays, added with the file's existing
self-migrating pattern (`schema.sql:104`): `audience_years TEXT[]`, `audience_branches TEXT[]`
(`'{}'` = no restriction). New small table `user_audience(email, org_unit_path, year, branch, batch,
seen_at)`, upserted at login — it is what the admin dropdowns list and what "reaches N accounts" counts,
so neither is ever hard-coded.

### Rule

A user sees a notice when: (`audience` matches their role **or** they are admin)
**and** (`audience_years` empty **or** their year is in it)
**and** (`audience_branches` empty **or** their branch is in it). Matching is case-insensitive and alias-
folded. Alerts generated for a targeted notice inherit both arrays and are filtered server-side.

### Publisher UI

Two multi-select chips under the existing Audience dropdown in `NoticesAdminPage.tsx`: **Year** and
**Branch**. Empty selection = everyone (default, so nothing published today changes). Both show a live
"reaches ~N accounts" line from the counts in `user_audience`; a directory that has not reported any OU yet
shows an explanatory empty state instead of an empty box. Existing layout, spacing and colours only.

### Edge cases

- Directory unreachable / student outside an OU → no year, no branch: they see unrestricted notices only.
  Deliberately over-restrictive: a notice meant for one branch must never leak to the whole university.
- A notice targeted to a year the admin cannot classify nobody into still saves and lists normally, with
  "reaches 0 accounts" shown in the publisher's own colour for a warning.
- Staff and admin OUs carry no year: staff always pass the year test and admin sees everything (as today).
- Renamed OUs: `user_audience` is rewritten at every login, and the dropdowns list only values seen in the
  last 400 days, so a renamed batch drops out on its own.
- Existing notices have both arrays `'{}'` after migration, so today's behaviour is byte-for-byte unchanged.

### Acceptance

1. `node tests/noticeAudience.test.js` — the parse table above, alias folding, and the match rule each pass.
2. Publish "all students" → every student still sees it, exactly as before the change.
3. Publish to Y3 + CSE → a Y3-CSE student sees it; a Y3-AIML and a Y2-CSE student do not, on the dashboard,
   the Notice Board and the bell.
4. A student whose login could not be resolved sees unrestricted notices and nothing else.
5. An admin with no OU data still sees all notices, and can still publish without touching the new fields.
6. `npx tsc -b`, `npx oxlint` on the touched files and `node backend/tests/adminApi.test.js` exit clean.
7. Not verifiable from this machine: the real OU paths, the live `/resolve` call and PostgreSQL — I will say
   "not verified" rather than assume those.
