/**
 * UniOne Assistant & Google Calendar Integration Service
 * -----------------------------------------------------
 * Update `ASSISTANT_API_CONFIG` below (or set Vite env variables in `.env`)
 * to connect your live chatbot / Google Calendar API endpoint.
 */

export const ASSISTANT_API_CONFIG = {
  /** Your backend or LLM/Agent API endpoint (e.g. "https://api.yourdomain.com/assistant") */
  endpoint: import.meta.env.VITE_ASSISTANT_API_URL || '',
  /** Your Assistant / LLM API key */
  apiKey: import.meta.env.VITE_ASSISTANT_API_KEY || '',
  /** Your Google Calendar OAuth / API key or backend calendar endpoint */
  googleCalendarEndpoint: import.meta.env.VITE_GOOGLE_CALENDAR_API_URL || '',
  googleCalendarApiKey: import.meta.env.VITE_GOOGLE_CALENDAR_API_KEY || ''
};

export interface ScheduledCalendarTask {
  id: string;
  title: string;
  when: string;
  calendar: string;
}

export interface AssistantResponse {
  reply: string;
  scheduledTask?: ScheduledCalendarTask;
}

export async function sendAssistantMessage(prompt: string): Promise<AssistantResponse> {
  // If you have configured a live API endpoint, forward the request there:
  if (ASSISTANT_API_CONFIG.endpoint) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (ASSISTANT_API_CONFIG.apiKey) {
      headers.Authorization = `Bearer ${ASSISTANT_API_CONFIG.apiKey}`;
    }

    const res = await fetch(ASSISTANT_API_CONFIG.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message: prompt,
        googleCalendarApiKey: ASSISTANT_API_CONFIG.googleCalendarApiKey || undefined,
        googleCalendarEndpoint: ASSISTANT_API_CONFIG.googleCalendarEndpoint || undefined
      })
    });

    if (!res.ok) {
      throw new Error(`Assistant API returned ${res.status}`);
    }

    return (await res.json()) as AssistantResponse;
  }

  // Local demo fallback until you plug in your API in ASSISTANT_API_CONFIG
  const lower = prompt.toLowerCase();
  if (
    lower.includes('schedule') ||
    lower.includes('add') ||
    lower.includes('remind') ||
    lower.includes('calendar') ||
    lower.includes('task') ||
    lower.includes('meeting')
  ) {
    const cleanedTitle = prompt
      .replace(/^(please\s+)?(schedule|add|create|set|book)\s+(a\s+)?/i, '')
      .trim();
    return {
      reply:
        'I have prepared this task for your Google Calendar. Connect your API key in src/services/assistantService.ts to sync it live.',
      scheduledTask: {
        id: `task-${Date.now()}`,
        title: cleanedTitle ? cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1) : 'Scheduled Task',
        when: lower.includes('tomorrow') ? 'Tomorrow · 5:00 pm' : 'Today · 5:00 pm',
        calendar: 'Google Calendar (Primary)'
      }
    };
  }

  if (lower.includes('today') || lower.includes('show') || lower.includes('list')) {
    return {
      reply:
        'Today you have Discrete Mathematics at 10:00 am, Database Lab at 11:15 am, and Elective selection due at 5:00 pm. Ask me to schedule any new task or reminder!'
    };
  }

  return {
    reply:
      'I can schedule tasks on Google Calendar, set reminders, and help with your campus schedule. Try: "Schedule Discrete Math revision tomorrow at 5 pm".'
  };
}
