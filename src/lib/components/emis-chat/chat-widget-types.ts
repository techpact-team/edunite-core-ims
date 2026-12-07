// Shared types for the EMIS chat widget core state.
export type Direction = "inbound" | "outbound" | "system";
export type MsgStatus = "pending" | "sent" | "failed";

export interface ChatMessage {
  body?: string;
  direction?: Direction;
  status?: MsgStatus;
  dateAdded?: string;
  attachments?: string[];
}

export interface ChatState {
  config?: any;
  messages?: ChatMessage[];
  hasMoreHistory?: boolean;
  historyLoading?: boolean;
  agentTyping?: boolean;
  unreadCount?: number;
  canSend?: boolean;
  sendBlockedUntil?: number | null;
  captchaRequired?: boolean;
  captchaStatusMessage?: string;
  rateLimited?: boolean;
  connection?: string;
  showContactForm?: boolean;
  feedbackRequested?: boolean;
  feedbackSubmitted?: boolean;
  ended?: boolean;
  endedReason?: string | null;
  contactFormSubmitted?: boolean;
  requestState?: string;
  error?: { message?: string; field?: string; code?: string } | null;
  awaitingChatTypeSelection?: boolean;
  activeChatType?: string | null;
  detectedCountry?: string | null;
  attachments?: any[];
}

export const attachmentKind = (u: string) =>
  /\.(mp4|mov|webm)(\?|$)/i.test(u)
    ? "video"
    : /\.(mp3|m4a|wav|ogg)(\?|$)/i.test(u)
      ? "audio"
      : /\.(png|jpe?g|gif|webp|heic)(\?|$)/i.test(u)
        ? "image"
        : "file";

export const fmtChatTime = (d?: string) => {
  if (!d) return "";
  try {
    return new Date(d).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
};
