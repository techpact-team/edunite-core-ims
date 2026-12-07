import { useEffect, useRef, useState } from "react";
import { chatWidgetCopy } from "../../chat-widget-copy";
import { chatWidgetStyles } from "./chat-widget-styles";
import { ChatIcon, SendIcon } from "./chat-widget-icons";
import { emisKnowledgeBase, type EmisKbEntry } from "./emis-knowledge-base";

type Role = "user" | "assistant";
interface ChatMessage {
  id: string;
  role: Role;
  text: string;
  ts: number;
}

const WELCOME: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "Hi! I'm the EMIS Assistant. I can answer quick questions about the Edunite2Serve system — requisitions, tasks, attendance, leave, dashboards, roles and more. What would you like to know?",
  ts: Date.now(),
};

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreEntry(entry: EmisKbEntry, q: string): number {
  const nq = normalize(q);
  if (!nq) return 0;
  let score = 0;
  for (const kw of entry.keywords) {
    const nk = normalize(kw);
    if (!nk) continue;
    if (nq.includes(nk)) {
      // Longer keyword matches weigh more.
      score += 1 + Math.min(nk.length / 6, 2);
    }
  }
  return score;
}

function findAnswer(question: string): string {
  const nq = normalize(question);
  if (!nq) {
    return "Could you type your question? For example: “How do I submit a requisition?”";
  }

  let best: EmisKbEntry | null = null;
  let bestScore = 0;
  for (const entry of emisKnowledgeBase) {
    const s = scoreEntry(entry, question);
    if (s > bestScore) {
      bestScore = s;
      best = entry;
    }
  }

  if (best && bestScore > 0) return best.answer;

  // Greetings / small talk.
  if (/\b(hi|hello|hey|greetings|good (morning|afternoon|evening))\b/.test(nq)) {
    return "Hello! I'm the EMIS Assistant. Ask me anything about the Edunite2Serve system — for example: how to submit a requisition, where to find your tasks, or how leave approval works.";
  }
  if (/\b(thanks|thank you|thx|appreciate)\b/.test(nq)) {
    return "You're welcome! Is there anything else you'd like to know about EMIS?";
  }
  if (/\b(bye|goodbye|see you|cya)\b/.test(nq)) {
    return "Goodbye! Feel free to open the EMIS Assistant anytime you need quick help.";
  }
  if (/\b(who are you|what are you|your name|what can you do|help)\b/.test(nq)) {
    return "I'm the EMIS Assistant — a built-in guide for the Edunite2Serve Integrated Management System. I can explain how requisitions, tasks, attendance, leave, dashboards and roles work. Try asking “How do I submit a requisition?” or “Where are my tasks?”.";
  }

  return "I'm not sure I have a specific answer for that yet, but I can help with EMIS topics like requisitions, finance approvals, tasks, attendance, leave, dashboards, roles and password resets. Could you rephrase, or pick one of the quick questions below?";
}

export function EmisChatWidget() {
  const [open, setOpen] = useState(false);
  const [showTeaser, setShowTeaser] = useState(true);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [typing, setTyping] = useState(false);

  const threadRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const idRef = useRef(1);

  // Scroll to bottom on new messages / typing.
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing, open]);

  // Focus the input when the panel opens.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(t);
  }, [open]);

  // Hide the teaser after a little while so it doesn't linger.
  useEffect(() => {
    if (!showTeaser) return;
    const t = setTimeout(() => setShowTeaser(false), 12000);
    return () => clearTimeout(t);
  }, [showTeaser]);

  const pushMessage = (role: Role, text: string) => {
    setMessages((prev) => [...prev, { id: `m${idRef.current++}`, role, text, ts: Date.now() }]);
  };

  const respond = (question: string) => {
    setTyping(true);
    const answer = findAnswer(question);
    const delay = Math.min(400 + answer.length * 6, 1400);
    setTimeout(() => {
      setTyping(false);
      pushMessage("assistant", answer);
    }, delay);
  };

  const sendMessage = (content: string) => {
    const body = content.trim();
    if (!body || typing) return;
    pushMessage("user", body);
    setText("");
    respond(body);
  };

  return (
    <>
      {!open && (
        <div className="emis-chat-launcher-wrap">
          {showTeaser && (
            <div
              className="emis-chat-teaser"
              onClick={() => {
                setShowTeaser(false);
                setOpen(true);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  setShowTeaser(false);
                  setOpen(true);
                }
              }}
            >
              <span>{chatWidgetCopy.teaser}</span>
              <button
                className="emis-chat-teaser-x"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowTeaser(false);
                }}
                aria-label="Dismiss"
              >
                ×
              </button>
            </div>
          )}
          <button
            className="emis-chat-launcher"
            onClick={() => {
              setShowTeaser(false);
              setOpen(true);
            }}
            aria-label="Open EMIS chat"
          >
            <ChatIcon />
          </button>
        </div>
      )}

      {open && (
        <div className="emis-chat-panel">
          <div className="emis-chat-header">
            <div className="emis-chat-header-info">
              <div className="emis-chat-avatar">
                <ChatIcon />
              </div>
              <div>
                <div className="emis-chat-title">{chatWidgetCopy.heading}</div>
                <div className="emis-chat-sub">
                  {typing ? "Typing…" : chatWidgetCopy.subHeading}
                </div>
              </div>
            </div>
            <button
              className="emis-chat-close"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
            >
              ×
            </button>
          </div>

          <div className="emis-chat-body">
            <div className="emis-chat-thread" ref={threadRef}>
              {messages.map((m) => (
                <div key={m.id} className={`emis-chat-msg ${m.role === "user" ? "out" : "in"}`}>
                  <div className="emis-chat-bubble">
                    <p className="emis-chat-bubble-text" style={{ whiteSpace: "pre-wrap" }}>
                      {m.text}
                    </p>
                  </div>
                </div>
              ))}
              {typing && (
                <div className="emis-chat-typing">
                  <span /> <span /> <span />
                </div>
              )}
            </div>

            {!typing && messages.length <= 1 && (
              <div className="emis-chat-quick">
                {chatWidgetCopy.quickReplies.map((q) => (
                  <button key={q} className="emis-chat-quick-chip" onClick={() => sendMessage(q)}>
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div className="emis-chat-composer">
              <div className="emis-chat-composer-row">
                <textarea
                  ref={inputRef}
                  className="emis-chat-input"
                  rows={1}
                  value={text}
                  placeholder="Type a message…"
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage(text);
                    }
                  }}
                />
                <button
                  className="emis-chat-send"
                  disabled={!text.trim() || typing}
                  onClick={() => sendMessage(text)}
                  aria-label="Send"
                >
                  <SendIcon />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{chatWidgetStyles}</style>
    </>
  );
}
