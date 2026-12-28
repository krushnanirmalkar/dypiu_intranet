export interface GoogleChatSendRequest {
  spaceId: string;
  recipientName: string;
  text: string;
}

export interface GoogleChatSendResponse {
  deliveredLive: boolean;
  messageName?: string;
  replyText?: string;
}

/**
 * Configure your Google Chat API credentials or backend proxy here.
 * - For Google Chat REST API v1 (`https://chat.googleapis.com/v1`), supply an
 *   OAuth 2.0 `accessToken` with `https://www.googleapis.com/auth/chat.messages.create`
 *   or point `endpoint` to your backend proxy / Google Apps Script webhook.
 */
export const GOOGLE_CHAT_CONFIG = {
  endpoint: '', // e.g. 'https://chat.googleapis.com/v1' or '/api/google-chat'
  accessToken: '',
  webhookUrl: '', // Optional incoming webhook URL for a Google Chat space
  spaceMap: {
    ananya: 'spaces/AAQA_ananya',
    rahul: 'spaces/AAQA_rahul',
    priya: 'spaces/AAQA_priya',
    vikram: 'spaces/AAQA_vikram',
    sneha: 'spaces/AAQA_sneha',
    cs3: 'spaces/AAQA_cs3',
    hostel: 'spaces/AAQA_hostel',
  } as Record<string, string>,
};

export function isGoogleChatConfigured(): boolean {
  return Boolean(
    (GOOGLE_CHAT_CONFIG.endpoint && GOOGLE_CHAT_CONFIG.accessToken) ||
      GOOGLE_CHAT_CONFIG.webhookUrl
  );
}

export async function sendGoogleChatMessage(
  req: GoogleChatSendRequest
): Promise<GoogleChatSendResponse> {
  if (GOOGLE_CHAT_CONFIG.webhookUrl) {
    const res = await fetch(GOOGLE_CHAT_CONFIG.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: req.text }),
    });
    if (res.ok) {
      const data = (await res.json()) as { name?: string };
      return { deliveredLive: true, messageName: data.name };
    }
  }

  if (GOOGLE_CHAT_CONFIG.endpoint && GOOGLE_CHAT_CONFIG.accessToken) {
    const space = GOOGLE_CHAT_CONFIG.spaceMap[req.spaceId] || `spaces/${req.spaceId}`;
    const base = GOOGLE_CHAT_CONFIG.endpoint.replace(/\/$/, '');
    const res = await fetch(`${base}/${space}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GOOGLE_CHAT_CONFIG.accessToken}`,
      },
      body: JSON.stringify({ text: req.text }),
    });
    if (res.ok) {
      const data = (await res.json()) as { name?: string };
      return { deliveredLive: true, messageName: data.name };
    }
  }

  return {
    deliveredLive: false,
    replyText: `Queued for Google Chat (${req.recipientName}). Add your OAuth token or webhook in src/services/googleChatService.ts to sync live.`,
  };
}
