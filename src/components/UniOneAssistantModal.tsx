import React, { useEffect, useRef, useState } from 'react';
import {
  ASSISTANT_API_CONFIG,
  sendAssistantMessage,
  type ScheduledCalendarTask
} from '../services/assistantService';

interface AssistantMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  scheduledTask?: ScheduledCalendarTask;
}

interface UniOneAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
}

const QUICK_PROMPTS = [
  'Schedule Discrete Math tomorrow at 5 pm',
  'Show my tasks today',
  'Add Elective reminder at 5 pm'
];

export const UniOneAssistantModal: React.FC<UniOneAssistantModalProps> = ({
  isOpen,
  onClose,
  userName = 'there'
}) => {
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: `Hi ${userName}, I’m Maya. Ask me to schedule tasks on Google Calendar or check your day.`
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const popupRef = useRef<HTMLElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const isLiveConfigured = Boolean(ASSISTANT_API_CONFIG.endpoint);

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!rawText) setInput('');
    setLoading(true);

    try {
      const response = await sendAssistantMessage(text);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: response.reply,
          scheduledTask: response.scheduledTask
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'bot',
          text: err instanceof Error ? err.message : 'Unable to reach Maya API.'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      ref={popupRef}
      className="ui-maya-popup"
      data-open={isOpen ? 'true' : 'false'}
      aria-hidden={!isOpen}
      role="dialog"
      aria-label="Maya"
    >
      <header className="ui-maya-header">
        <div className="ui-maya-brand">
          <div className="ui-maya-avatar" aria-hidden="true">
            <img src="/maya-mascot.jpg" alt="" className="ui-maya-mascot" />
          </div>
          <div>
            <div className="ui-maya-name-row">
              <h2 className="ui-maya-title">Maya</h2>
              <span className="ui-maya-dot" aria-hidden="true" />
            </div>
            <div className="ui-maya-subtitle">
              {isLiveConfigured ? 'Google Calendar Connected' : 'Campus AI · Google Calendar'}
            </div>
          </div>
        </div>
        <button
          type="button"
          className="ui-maya-close"
          onClick={onClose}
          aria-label="Close Maya"
          tabIndex={isOpen ? 0 : -1}
        >
          <svg
            width="14"
            height="14"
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
      </header>

      <div className="ui-maya-chips">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            className="ui-maya-chip"
            onClick={() => void handleSend(q)}
            tabIndex={isOpen ? 0 : -1}
          >
            {q}
          </button>
        ))}
      </div>

      <div className="ui-maya-messages">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`ui-maya-msg ${msg.sender === 'user' ? 'is-user' : 'is-bot'}`}
          >
            <div className="ui-maya-bubble">{msg.text}</div>
            {msg.scheduledTask && (
              <div className="ui-maya-event">
                <div className="ui-maya-event-top">
                  <span className="ui-maya-event-badge">Google Calendar</span>
                </div>
                <div className="ui-maya-event-title">{msg.scheduledTask.title}</div>
                <div className="ui-maya-event-meta">
                  {msg.scheduledTask.when} · {msg.scheduledTask.calendar}
                </div>
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="ui-maya-msg is-bot">
            <div className="ui-maya-bubble">Thinking…</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form
        className="ui-maya-composer"
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
      >
        <input
          type="text"
          className="ui-maya-input"
          placeholder="Ask Maya…"
          aria-label="Message Maya"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          tabIndex={isOpen ? 0 : -1}
        />
        <button
          type="submit"
          className="ui-maya-send"
          disabled={!input.trim() || loading}
          aria-label="Send message to Maya"
          tabIndex={isOpen ? 0 : -1}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M22 2L11 13" />
            <path d="M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
        </button>
      </form>
    </section>
  );
};
