import { attachmentKind, fmtChatTime, type ChatMessage } from "./chat-widget-types";

export function MessageBubble({ msg }: { msg: ChatMessage }) {
  if (msg.direction === "system") {
    return (
      <div className="emis-chat-sys">
        <span>{msg.body}</span>
      </div>
    );
  }
  const outbound = msg.direction === "outbound";
  return (
    <div className={outbound ? "emis-chat-msg out" : "emis-chat-msg in"}>
      <div className="emis-chat-bubble">
        {msg.body && <p className="emis-chat-bubble-text">{msg.body}</p>}
        {(msg.attachments ?? []).map((u, i) => {
          const k = attachmentKind(u);
          if (k === "image")
            return (
              <a key={i} href={u} target="_blank" rel="noopener noreferrer">
                <img src={u} alt="attachment" className="emis-chat-att-img" />
              </a>
            );
          if (k === "video")
            return <video key={i} src={u} controls className="emis-chat-att-media" />;
          if (k === "audio")
            return <audio key={i} src={u} controls className="emis-chat-att-audio" />;
          return (
            <a
              key={i}
              href={u}
              target="_blank"
              rel="noopener noreferrer"
              className="emis-chat-att-file"
            >
              📎 {u.split("/").pop()?.split("?")[0] || "file"}
            </a>
          );
        })}
      </div>
      <div className="emis-chat-meta">
        {fmtChatTime(msg.dateAdded)}
        {outbound && msg.status === "pending" && " · sending…"}
        {outbound && msg.status === "failed" && " · failed"}
      </div>
    </div>
  );
}
