import React, { useEffect, useState } from 'react';
import {
  isGoogleChatConfigured,
  sendGoogleChatMessage
} from '../services/googleChatService';

export interface ChatContact {
  id: string;
  name: string;
  role: string;
  initial: string;
  color: string;
  type: 'people' | 'groups';
}

export interface ChatMessage {
  from: 'them' | 'me';
  text: string;
  time: string;
}

const ALL_CONTACTS: ChatContact[] = [
  { id: 'ananya', name: 'Dr. Ananya Sharma', role: 'Dean Academics', initial: 'A', color: '#D9531E', type: 'people' },
  { id: 'rahul', name: 'Prof. Rahul Deshmukh', role: 'Computer Science faculty', initial: 'R', color: '#0074B8', type: 'people' },
  { id: 'priya', name: 'Ms. Priya Nair', role: 'Registrar and transcripts office', initial: 'P', color: '#23803A', type: 'people' },
  { id: 'vikram', name: 'Dr. Vikram Patil', role: 'Research and innovation cell', initial: 'V', color: '#6B4FBB', type: 'people' },
  { id: 'sneha', name: 'Prof. Sneha Kulkarni', role: 'Student welfare and hostel cell', initial: 'S', color: '#B0185A', type: 'people' },
  { id: 'cs3', name: 'Computer Science, Year 3', role: 'Group · 48 members', initial: 'C', color: '#0B2559', type: 'groups' },
  { id: 'hostel', name: 'Hostel announcements', role: 'Group · 220 members', initial: 'H', color: '#B45F06', type: 'groups' }
];

const INITIAL_MSGS: Record<string, ChatMessage[]> = {
  ananya: [
    { from: 'them', text: 'Hi Krushna, the end semester schedule is out. Do check the notice board.', time: '10:12 am' },
    { from: 'me', text: 'Thank you! I will go through it today.', time: '10:20 am' }
  ],
  rahul: [{ from: 'them', text: 'Please submit your lab record before Friday.', time: '9:41 am' }],
  priya: [{ from: 'them', text: 'Your transcript request is ready for pickup.', time: 'Yesterday' }],
  vikram: [{ from: 'them', text: 'Interested in the research internship? Drop by my cabin.', time: 'Monday' }],
  sneha: [
    { from: 'them', text: 'Your hostel room change has been approved.', time: 'Sunday' },
    { from: 'me', text: 'That is great news, thank you!', time: 'Sunday' }
  ],
  cs3: [
    { from: 'them', text: 'Anyone have the notes from yesterday’s lecture?', time: '11:05 am' },
    { from: 'them', text: 'I can share mine in a bit.', time: '11:08 am' },
    { from: 'them', text: 'Thanks, that would help a lot.', time: '11:09 am' }
  ],
  hostel: [
    { from: 'them', text: 'Mess timings will change during exam week.', time: '8:30 am' },
    { from: 'them', text: 'Details are on the notice board.', time: '8:31 am' }
  ]
};

interface UniOneChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  userInitial?: string;
  onUnreadChange?: (total: number) => void;
}

export const UniOneChatModal: React.FC<UniOneChatModalProps> = ({
  isOpen,
  onClose,
  userInitial = 'K',
}) => {
  const [showPane, setShowPane] = useState(false);
  const [activeId, setActiveId] = useState<string>('ananya');
  const [filter, setFilter] = useState<'all' | 'people' | 'groups'>('all');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [unread, setUnread] = useState<Record<string, number>>({
    ananya: 0,
    rahul: 1,
    priya: 0,
    vikram: 0,
    sneha: 0,
    cs3: 3,
    hostel: 2
  });
  const [msgs, setMsgs] = useState<Record<string, ChatMessage[]>>(INITIAL_MSGS);
  const [sending, setSending] = useState(false);
  const googleChatReady = isGoogleChatConfigured();

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const contacts = ALL_CONTACTS
    .filter((c) => (filter === 'all' || c.type === filter) && (!q || c.name.toLowerCase().includes(q) || c.role.toLowerCase().includes(q)))
    .map((c) => {
      const m = msgs[c.id] || [{ from: 'them', text: 'Hello', time: 'Just now' }];
      const last = m[m.length - 1];
      const u = unread[c.id] || 0;
      return {
        ...c,
        preview: (last.from === 'me' ? 'You: ' : '') + last.text,
        time: last.time,
        unread: u,
        hasUnread: u > 0,
        pick: () => {
          setActiveId(c.id);
          setShowPane(true);
          setUnread((prev) => ({ ...prev, [c.id]: 0 }));
        }
      };
    });

  const chips = [
    { id: 'all' as const, label: 'All' },
    { id: 'people' as const, label: 'People' },
    { id: 'groups' as const, label: 'Groups' }
  ];

  const active = ALL_CONTACTS.find((c) => c.id === activeId) || ALL_CONTACTS[0];
  const activeThread = (msgs[activeId] || []).slice().reverse().map((m) => ({
    text: m.text,
    time: m.time,
    me: m.from === 'me'
  }));

  const stamp = () =>
    new Date()
      .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
      .toLowerCase();

  const handleSend = async () => {
    const t = draft.trim();
    if (!t || sending) return;
    const currentId = activeId;
    const recipientName = active.name;
    setDraft('');
    setSending(true);
    setMsgs((prev) => ({
      ...prev,
      [currentId]: [...(prev[currentId] || []), { from: 'me', text: t, time: stamp() }]
    }));

    try {
      const result = await sendGoogleChatMessage({
        spaceId: currentId,
        recipientName,
        text: t
      });
      if (!result.deliveredLive && result.replyText) {
        setTimeout(() => {
          setMsgs((prev) => ({
            ...prev,
            [currentId]: [
              ...(prev[currentId] || []),
              { from: 'them', text: result.replyText as string, time: stamp() }
            ]
          }));
        }, 700);
      }
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <section className={`chat-win ${showPane ? 'pane' : ''}`} aria-label="Messages">
      {/* Left List Pane */}
      <aside className="chat-list">
        <header className="chat-hdr">
          <span className="chat-avatar" style={{ '--av-size': '40px', '--av-fs': '16px' } as React.CSSProperties} aria-hidden="true">
            {userInitial}
          </span>
          <div className="chat-hdr-meta">
            <span className="chat-hdr-title">Messages</span>
            <span className="chat-hdr-sub">
              <span className={`chat-gchat-dot ${googleChatReady ? 'is-live' : ''}`} aria-hidden="true" />
              Google Chat {googleChatReady ? '· Connected' : '· Ready to connect'}
            </span>
          </div>
          <button className="chat-icon-btn" onClick={onClose} aria-label="Close messages">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18"></path>
            </svg>
          </button>
        </header>

        <div className="chat-tools">
          <label className="chat-search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <path d="M20 20l-3.5-3.5"></path>
            </svg>
            <input
              className="chat-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search people and groups"
              placeholder="Search people and groups"
            />
          </label>

          <div className="chat-chips" role="group" aria-label="Filter chats">
            {chips.map((chip) => (
              <button
                key={chip.id}
                className={`chat-chip${filter === chip.id ? ' is-on' : ''}`}
                onClick={() => setFilter(chip.id)}
                aria-pressed={filter === chip.id}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <div className="chat-rows">
          {contacts.map((c) => (
            <button
              key={c.id}
              className={`chat-row${c.id === activeId ? ' is-active' : ''}`}
              onClick={c.pick}
              aria-current={c.id === activeId ? 'true' : undefined}
            >
              <span className="chat-avatar" style={{ '--av-color': c.color, '--av-ink': '#fff' } as React.CSSProperties} aria-hidden="true">
                {c.initial}
              </span>
              <span className="chat-row-main">
                <span className="chat-row-name">{c.name}</span>
                <span className="chat-row-preview">{c.preview}</span>
              </span>
              <span className="chat-row-meta">
                <span className="chat-time">{c.time}</span>
                {c.hasUnread && <span className="chat-badge">{c.unread}</span>}
              </span>
            </button>
          ))}
          {contacts.length === 0 && (
            <p className="chat-empty">No one found. Try another name.</p>
          )}
        </div>
        <div className="chat-foot">
          <span className="chat-foot-status">
            <span className={`chat-gchat-dot ${googleChatReady ? 'is-live' : ''}`} aria-hidden="true" />
            Synced with Google Chat
          </span>
          <a
            href="https://chat.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="chat-foot-link"
          >
            Open Google Chat
          </a>
        </div>
      </aside>

      {/* Right Conversation Pane */}
      <div className="chat-pane">
        <header className="chat-pane-hdr">
          <button className="chat-back" onClick={() => setShowPane(false)} aria-label="Back to chats">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 6l-6 6 6 6"></path>
            </svg>
          </button>
          <span className="chat-avatar" style={{ '--av-size': '44px', '--av-fs': '19px', '--av-color': active.color, '--av-ink': '#fff' } as React.CSSProperties} aria-hidden="true">
            {active.initial}
          </span>
          <span className="chat-peer">
            <span className="chat-peer-name">{active.name}</span>
            <span className="chat-peer-role">{active.role}</span>
          </span>
        </header>

        <div className="chat-thread">
          {activeThread.map((m, idx) => (
            <div key={idx} className={`chat-bubble${m.me ? ' me' : ''}`}>
              <div className="chat-bubble-text">{m.text}</div>
              <div className="chat-bubble-time">{m.time}</div>
            </div>
          ))}
          <div className="chat-day">Today</div>
        </div>

        <div className="chat-compose">
          <input
            className="chat-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Type a message"
            placeholder="Type a message"
          />
          <button className="chat-send" onClick={handleSend} aria-label="Send message">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"></path>
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
};
