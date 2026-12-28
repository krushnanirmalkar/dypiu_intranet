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
