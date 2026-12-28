# Request to DYPIU Google Workspace administration — Google Chat integration

**From:** UniOne / dypiu_intranet student project
**Purpose:** connect the "Messages" section of the UniOne intranet to Google Chat through the Google Chat API.
**Blocking items are marked BLOCKER.** Everything in section 5 is done by us, not by you.

---

## 1. Confirm the ground rules (2 minutes, no setup)

| # | Question | Why we need it |
|---|---|---|
| 1.1 | Are **Google Chat** and **Google Meet** switched on for the student and staff organisational units? | Chat is frequently disabled for student accounts in Workspace for Education tenants. If it is off for students, no integration can reach them. |
| 1.2 | Does the tenant **allow users to install third-party apps** from the Marketplace? (Admin console → Devices & Networks / Apps → Google Workspace Marketplace apps → Install and manage apps) | If installs are blocked, only staff accounts (or an admin-installed app) can use the bridge. |
| 1.3 | Are students allowed to see the **"unverified app" consent warning** and continue? (Admin console → Security → API controls → Domain-wide delegation / Unverified apps) | A student-owned OAuth client is "unverified"; a tenant policy of *Block* makes user sign-in impossible. |

## 2. App installation — BLOCKER

The Google Chat app we register in Google Cloud must be **installed in the dypiu Workspace domain** before it can join any Space or post any message.

Please choose one:

- **A. Admin install (recommended, works for the whole campus).** We publish the Chat app as a private listing in the Google Workspace Marketplace; you install it from Admin console → Apps → Google Workspace Marketplace apps → choose *everyone in one OU or specific OUs*. Nothing is published publicly.
- **B. Trusted-tester install (pilot only).** We add up to a small list of staff/stUDENT addresses as trusted testers. No admin install is needed for the accounts we list, but only those accounts can use it, and your Marketplace policy still has to allow the install. Good for a 10-person pilot, not for the campus.

We need the app installed as **Google Chat app**, not as an add-on.

## 3. Service account and domain-wide delegation — BLOCKER

Our server acts on Chat with a **service account** (a non-interactive Google identity in our Cloud project). It cannot act in the domain until the grant is recorded.

Please add, in **Admin console → Security → API controls → Domain-wide delegation → Add new**:

- **Client ID:** `<service-account-client-id>` *(we supply; numeric, no e-mail)*
- **OAuth Scopes (comma separated):**

```text
https://www.googleapis.com/auth/chat.spaces,
https://www.googleapis.com/auth/chat.messages,
https://www.googleapis.com/auth/chat.memberships,
https://www.googleapis.com/auth/chat.users.readaccess
```

- **Authorise for:** the OUs that will use Messages (all students + staff), or the whole domain.

Read-only alternatives if you prefer a narrower grant: `chat.spaces:readonly`, `chat.messages:readonly`. Posting messages requires the non-readonly `chat.messages` scope — there is no way around that one.

*If instead you want the app to be created inside a Google Cloud project that **you** own, tell us; that removes the "unverified app" warning for students entirely and is the cleanest path.*

## 4. Network, events and the directory

| # | Item | Detail |
|---|---|---|
| 4.1 | **Public HTTPS endpoint** | Google posts card and mention callbacks to `https://intranet.dypiu… /api/integrations/googlechat/webhook`. Our ingress must have a valid certificate and answer within about 3 seconds. If your firewall is the only path in, please open that path for Google's callbacks. |
| 4.2 | **Verified domain** | A Chat app's avatar, homepage and privacy URLs must be hosted on a domain we own and verify. We need `intranet.dypiu…` (or whichever hostname you approve) to be usable and, if you hold the DNS, a DNS TXT record so we can prove ownership in Search Console. |
| 4.3 | **New message events (optional, for live updates)** | To receive new messages without polling, we use the Google Workspace Events API / Pub/Sub push. This needs the same service account plus the notification scope granted in 3, and permission to create a push subscription against our HTTPS endpoint. Without it we poll every few seconds instead — works, just less timely. |
| 4.4 | **Account and group mapping** | To build a class or hostel Space automatically we need a reliable mapping from a UniOne login to a Google account, and either an existing **Google Group per class/hostel** we can add the app to, or read access to the directory: `https://www.googleapis.com/auth/admin.directory.user.readonly` and `.../auth/admin.directory.group.readonly`. If neither exists, spaces are created by hand by staff. |

## 5. What we do ourselves (nothing needed from you)

Google Cloud project; enabling the Chat API; the Chat app configuration and its webhook URL; the service account and its key; OAuth consent screen for the project; the intranet back end and UI; storing our side of the thread history in our own database; the code that labels bot-relayed messages in the interface.

## 6. Three decisions we cannot make for you

1. **Sender label.** Google does not let an app post as the student. Every bridged message shows the Chat app as sender, and our interface will say so out loud ("Relayed through Google Chat"). Do you accept that, or do you require the app to be used only for announcements from staff?
2. **1:1 chats.** The app is a member of Spaces; it is not a member of two people's private direct messages, and it cannot read them. So student↔teacher 1:1 conversations must live in Spaces the app belongs to. Confirm that is acceptable, or keep 1:1 chat local to the intranet.
3. **Retention and records.** Spaces created or joined by the app carry chat history. Please confirm which **Google Vault / Records retention rule** applies to that history for student data, and whether the app may be a member of student spaces at all.

## 7. If the answer to 2 or 3 in section 3 is no

Then a campus-wide Google Chat bridge is not possible today. The intranet keeps its own Messages back end (Express + PostgreSQL + Redis, already in the project), and Google Chat is reachable from each conversation by an "Open in Google Chat" link. That needs no approval from anyone and looks the same to students.

---

**Contact for the technical handover:** the project owner can supply the service-account client ID, the Chat app listing link and the webhook URL on request.
