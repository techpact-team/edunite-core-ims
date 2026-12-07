import { useEffect, useRef, useState } from "react";
import { chatWidgetConfig, loadChatCore } from "../../chat-widget-config";
import { chatWidgetCopy } from "../../chat-widget-copy";
import { chatWidgetStyles } from "./chat-widget-styles";
import { ChatIcon, SendIcon, PaperclipIcon } from "./chat-widget-icons";
import { MessageBubble } from "./MessageBubble";
import { ContactForm } from "./ContactForm";
import type { ChatState } from "./chat-widget-types";

export function EmisChatWidget() {
  const [client, setClient] = useState<any>(null);
  const [state, setState] = useState<ChatState>({});
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [showTeaser, setShowTeaser] = useState(true);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [quickSent, setQuickSent] = useState(false);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const threadRef = useRef<HTMLDivElement | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);
  const openIntentRef = useRef(false);

  // Create the chat client once, after first paint.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const core = await loadChatCore(chatWidgetConfig.coreUrl);
        if (cancelled) return;
        const createChatClient = (core as any).createChatClient;
        if (typeof createChatClient !== "function") {
          setState({ error: { message: "Chat core unavailable." } });
          return;
        }
        const chat = createChatClient({
          locationId: chatWidgetConfig.locationId,
          widgetId: chatWidgetConfig.chatWidgetId,
          marketplaceUrl: chatWidgetConfig.marketplaceUrl,
          source: chatWidgetConfig.source,
        });
        if (cancelled) {
          chat.close?.();
          return;
        }
        unsubRef.current = chat.subscribe((s: ChatState) => setState(s ?? {}));
        setClient(chat);
        if (openIntentRef.current) {
          openIntentRef.current = false;
          chat.setPanelOpen(true);
          await chat.open();
        }
      } catch (e: any) {
        if (!cancelled) setState({ error: { message: e?.message ?? "Could not load chat." } });
      }
    })();
    return () => {
      cancelled = true;
      unsubRef.current?.();
      unsubRef.current = null;
    };
  }, []);

  // Attach the captcha anchor once the panel is mounted.
  useEffect(() => {
    if (client && open && panelRef.current) {
      client.setCaptchaAnchor?.(panelRef.current);
    }
  }, [client, open]);

  // Scroll to bottom on new messages / typing.
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [state.messages, state.agentTyping]);

  // Prefetch the core on idle.
  useEffect(() => {
    const onIdle = () => loadChatCore(chatWidgetConfig.coreUrl);
    if ("requestIdleCallback" in window) {
      (window as any).requestIdleCallback(onIdle, { timeout: 4000 });
    } else {
      setTimeout(onIdle, 2000);
    }
  }, []);

  const openPanel = async () => {
    setShowTeaser(false);
    if (!client) {
      openIntentRef.current = true;
      setOpen(true);
      return;
    }
    client.setPanelOpen(true);
    setOpen(true);
    try {
      await client.open();
    } catch (e: any) {
      setState((s) => ({
        ...s,
        error: { message: e?.message ?? "Could not open chat." },
      }));
    }
  };

  const closePanel = () => {
    setOpen(false);
    client?.setPanelOpen?.(false);
  };

  const sendMessage = async (content: string) => {
    if (!client) return;
    const uploading = (state.attachments ?? []).some((a) => a.status === "uploading");
    const ready = (state.attachments ?? [])
      .filter((a) => a.status === "uploaded")
      .map((a) => a.url);
    const body = content.trim();
    if (!state.canSend || uploading || (!body && !ready.length)) return;
    setText("");
    setQuickSent(true);
    try {
      await client.sendMessage({ text: body, attachments: ready });
    } catch (e: any) {
      setState((s) => ({ ...s, error: { message: e?.message ?? "Send failed." } }));
    }
  };

  const onPickFile = async (file: File) => {
    if (!client) return;
    try {
      await client.uploadAttachment(file);
    } catch {
      /* core surfaces upload_failed */
    }
  };

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    setFormErr(null);
    const fields = state.config?.contactForm?.fields ?? [];
    const missing = fields
      .filter((f: any) => f.required && !(formValues[f.value] ?? "").trim())
      .map((f: any) => f.label || f.value);
    if (missing.length) {
      setFormErr(`Please fill in: ${missing.join(", ")}.`);
      return;
    }
    if (state.config?.compliance?.consentRequired && !consent) {
      setFormErr("Please accept the consent notice to continue.");
      return;
    }
    const payload = Object.fromEntries(
      fields.map((f: any) => [f.value, formValues[f.value] ?? ""]),
    );
    try {
      await client.submitContactForm({ ...payload, consentGiven: consent });
    } catch (err: any) {
      setFormErr(err?.message ?? "Could not submit.");
    }
  };

  const restart = async () => {
    if (!client) return;
    try {
      await client.reset?.();
      await client.open?.();
    } catch {
      /* ignore */
    }
  };

  const cfg = state.config;
  const hasConfig = !!cfg;
  const liveChat = state.activeChatType === "liveChat";
  const emailChat = state.activeChatType === "emailChat";
  const attCfg = cfg?.liveChat?.attachments ?? {};
  const attachmentsEnabled = !!attCfg.enabled;
  const uploading = (state.attachments ?? []).some((a) => a.status === "uploading");
  const hasReadyAttachment = (state.attachments ?? []).some((a) => a.status === "uploaded");
  const showComposer =
    liveChat &&
    !state.showContactForm &&
    !state.feedbackRequested &&
    !state.feedbackSubmitted &&
    !state.ended;
  const messages = state.messages ?? [];

  return (
    <>
      {!open && (
        <div className="emis-chat-launcher-wrap">
          {showTeaser && (
            <div
              className="emis-chat-teaser"
              onClick={openPanel}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") openPanel();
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
            onClick={openPanel}
            aria-label="Open EMIS chat"
            onMouseEnter={() => loadChatCore(chatWidgetConfig.coreUrl)}
          >
            <ChatIcon />
            {state.unreadCount ? (
              <span className="emis-chat-badge">{state.unreadCount}</span>
            ) : null}
          </button>
        </div>
      )}

      {open && (
        <div className="emis-chat-panel" ref={panelRef}>
          <div className="emis-chat-header">
            <div className="emis-chat-header-info">
              <div className="emis-chat-avatar">
                <ChatIcon />
              </div>
              <div>
                <div className="emis-chat-title">{chatWidgetCopy.heading}</div>
                <div className="emis-chat-sub">
                  {state.agentTyping ? "Typing…" : chatWidgetCopy.subHeading}
                </div>
              </div>
            </div>
            <button className="emis-chat-close" onClick={closePanel} aria-label="Close chat">
              ×
            </button>
          </div>

          <div className="emis-chat-body">
            {!hasConfig && (
              <div className="emis-chat-loading">
                {state.error?.message ? (
                  <>
                    <p className="emis-chat-err">{state.error.message}</p>
                    <button className="emis-chat-btn" onClick={() => client?.open?.()}>
                      Retry
                    </button>
                  </>
                ) : (
                  <p>Starting EMIS…</p>
                )}
              </div>
            )}

            {hasConfig && state.awaitingChatTypeSelection && (
              <div className="emis-chat-card">
                <p className="emis-chat-card-q">How would you like to chat?</p>
                <div className="emis-chat-type-opts">
                  <button
                    className="emis-chat-btn"
                    onClick={() => client?.setActiveChatType?.("liveChat")}
                  >
                    Live Chat
                  </button>
                  <button
                    className="emis-chat-btn"
                    onClick={() => client?.setActiveChatType?.("emailChat")}
                  >
                    SMS / Email
                  </button>
                </div>
              </div>
            )}

            {hasConfig && emailChat && (
              <>
                {!state.contactFormSubmitted ? (
                  <ContactForm
                    state={state}
                    formValues={formValues}
                    setFormValues={setFormValues}
                    consent={consent}
                    setConsent={setConsent}
                    formErr={formErr}
                    onSubmit={submitForm}
                  />
                ) : (
                  <div className="emis-chat-thanks">
                    <p>Thanks! Your message has been received.</p>
                  </div>
                )}
              </>
            )}

            {hasConfig && liveChat && (
              <>
                <div className="emis-chat-thread" ref={threadRef}>
                  {state.hasMoreHistory && (
                    <button
                      className="emis-chat-history"
                      onClick={() => {
                        const el = threadRef.current;
                        const prev = el?.scrollHeight ?? 0;
                        client?.loadOlderMessages?.();
                        requestAnimationFrame(() => {
                          if (el) el.scrollTop = el.scrollHeight - prev;
                        });
                      }}
                    >
                      {state.historyLoading ? "Loading…" : "Load earlier messages"}
                    </button>
                  )}
                  {messages.map((m, i) => (
                    <MessageBubble key={i} msg={m} />
                  ))}
                  {state.agentTyping && (
                    <div className="emis-chat-typing">
                      <span /> <span /> <span />
                    </div>
                  )}
                </div>

                {!quickSent && messages.length === 0 && !state.showContactForm && (
                  <div className="emis-chat-quick">
                    {chatWidgetCopy.quickReplies.map((q) => (
                      <button
                        key={q}
                        className="emis-chat-quick-chip"
                        onClick={() => sendMessage(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                {state.showContactForm && (
                  <ContactForm
                    state={state}
                    formValues={formValues}
                    setFormValues={setFormValues}
                    consent={consent}
                    setConsent={setConsent}
                    formErr={formErr}
                    onSubmit={submitForm}
                  />
                )}

                {state.feedbackRequested && !state.feedbackSubmitted && (
                  <div className="emis-chat-card">
                    <p className="emis-chat-card-q">
                      {cfg?.liveChat?.feedbackMessage ?? "How did we do?"}
                    </p>
                    <div className="emis-chat-feedback">
                      <button onClick={() => client?.sendFeedback?.("positive")}>👍</button>
                      <button onClick={() => client?.sendFeedback?.("negative")}>👎</button>
                    </div>
                  </div>
                )}

                {state.feedbackSubmitted && !state.feedbackRequested && (
                  <div className="emis-chat-card">
                    <p>{cfg?.liveChat?.feedbackNote ?? "Thanks for your feedback."}</p>
                    <button className="emis-chat-btn" onClick={restart}>
                      Start a new chat
                    </button>
                  </div>
                )}

                {state.ended && (
                  <div className="emis-chat-card">
                    <button className="emis-chat-btn" onClick={restart}>
                      Restart conversation
                    </button>
                  </div>
                )}

                {state.error?.message && !state.captchaRequired && (
                  <p className="emis-chat-status">{state.error.message}</p>
                )}
                {state.captchaRequired && (
                  <p className="emis-chat-status">
                    {state.captchaStatusMessage ?? "Please complete the verification."}
                  </p>
                )}
                {(state.connection === "reconnecting" || state.connection === "offline") && (
                  <p className="emis-chat-status">Reconnecting…</p>
                )}

                {showComposer && (
                  <div className="emis-chat-composer">
                    {(state.attachments ?? []).map((a) => (
                      <div key={a.id} className="emis-chat-chip">
                        <span className="truncate">{a.name}</span>
                        {a.status === "uploading" && (
                          <span className="emis-chat-chip-prog">
                            {Math.round((a.progress ?? 0) * 100)}%
                          </span>
                        )}
                        {a.status === "failed" && (
                          <span className="emis-chat-chip-fail">failed</span>
                        )}
                        <button
                          onClick={() => client?.removeAttachment?.(a.id)}
                          aria-label="Remove"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <div className="emis-chat-composer-row">
                      {attachmentsEnabled &&
                        (state.attachments ?? []).length < (attCfg.maxFiles ?? 5) && (
                          <label className="emis-chat-attach" aria-label="Attach file">
                            <PaperclipIcon />
                            <input
                              type="file"
                              className="hidden"
                              accept={attCfg.acceptedTypes}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) onPickFile(f);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        )}
                      <textarea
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
                        disabled={
                          !state.canSend ||
                          uploading ||
                          state.captchaRequired ||
                          (!text.trim() && !hasReadyAttachment)
                        }
                        onClick={() => sendMessage(text)}
                        aria-label="Send"
                      >
                        <SendIcon />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <style>{chatWidgetStyles}</style>
    </>
  );
}
