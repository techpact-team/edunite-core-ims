/**
 * PrivateMessaging — Simple, secure one-to-one internal messaging between
 * authenticated EMIS users. Conversations are restricted to participants.
 *
 * Private messages do NOT count as formal approvals or executive reporting
 * submissions; they are contextual communication only.
 */
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, PrimaryButton } from "../ui-primitives";
import { Send, Search, MessageSquare, Lock } from "lucide-react";

interface StaffOption {
  staff_id: string;
  full_name: string;
  department_code: string | null;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  sender_staff_id: string;
  recipient_staff_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

function convId(a: string, b: string): string {
  return [a, b].sort().join("::");
}

export function PrivateMessaging() {
  const [staffId, setStaffId] = useState<string | null>(null);
  const [directory, setDirectory] = useState<StaffOption[]>([]);
  const [search, setSearch] = useState("");
  const [selectedPeer, setSelectedPeer] = useState<StaffOption | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData.user?.id;
      if (!uid || !active) return;
      const { data: binding } = await supabase
        .from("emis_staff_auth_bindings")
        .select("staff_id")
        .eq("auth_user_id", uid)
        .eq("is_active", true)
        .maybeSingle();
      if (active && binding?.staff_id) setStaffId(binding.staff_id as string);

      const { data: staff } = await supabase
        .from("emis_staff_directory")
        .select("staff_id, full_name, department_code")
        .eq("is_active", true)
        .order("full_name", { ascending: true });
      if (active && staff) setDirectory(staff as StaffOption[]);
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadMessages = useCallback(async () => {
    if (!staffId || !selectedPeer) return;
    setLoading(true);
    const peerId = selectedPeer.staff_id;
    const cid = convId(staffId, peerId);
    try {
      const { data } = await (supabase as any)
        .from("emis_messages")
        .select("*")
        .or(`conversation_id.eq.${cid}`)
        .order("created_at", { ascending: true })
        .limit(200);
      const rows = (data || []).filter(
        (r: MessageRow) =>
          (r.sender_staff_id === staffId && r.recipient_staff_id === peerId) ||
          (r.sender_staff_id === peerId && r.recipient_staff_id === staffId),
      );
      setMessages(rows as MessageRow[]);
    } catch {
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [staffId, selectedPeer]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const send = async () => {
    if (!staffId || !selectedPeer || !draft.trim()) return;
    setBusy(true);
    try {
      const cid = convId(staffId, selectedPeer.staff_id);
      const { data, error } = await (supabase as any)
        .from("emis_messages")
        .insert({
          conversation_id: cid,
          sender_staff_id: staffId,
          recipient_staff_id: selectedPeer.staff_id,
          body: draft.trim(),
        })
        .select("*")
        .maybeSingle();
      if (!error && data) {
        setMessages((prev) => [...prev, data as MessageRow]);
        setDraft("");
        void supabase.from("emis_notifications" as any).insert({
          recipient_staff_id: selectedPeer.staff_id,
          notification_type: "new_message",
          message: `New private message from your colleague`.slice(0, 500),
        });
      }
    } catch {
      // ignore
    } finally {
      setBusy(false);
    }
  };

  const filteredDir = directory.filter((s) => {
    if (s.staff_id === staffId) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.full_name.toLowerCase().includes(q) ||
      (s.department_code || "").toLowerCase().includes(q)
    );
  });

  const sendDisabled = busy || !selectedPeer || !draft.trim();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Messages"
        description="Private, one-to-one conversations with colleagues."
        icon={MessageSquare}
      />

      <div className="grid lg:grid-cols-[300px_1fr] gap-4">
        {/* Recipient picker */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search colleagues…"
              className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="space-y-1 max-h-[460px] overflow-y-auto">
            {filteredDir.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">
                No colleagues found.
              </p>
            ) : (
              filteredDir.slice(0, 60).map((s) => (
                <button
                  key={s.staff_id}
                  onClick={() => setSelectedPeer(s)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    selectedPeer?.staff_id === s.staff_id
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted text-foreground"
                  }`}
                >
                  <p className="font-medium truncate">{s.full_name}</p>
                  {s.department_code && (
                    <p className="text-[11px] opacity-70 truncate">{s.department_code}</p>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Conversation */}
        <div className="rounded-xl border border-border bg-card p-4 flex flex-col min-h-[520px]">
          {!selectedPeer ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-muted-foreground gap-2">
              <Lock className="w-8 h-8 opacity-40" />
              <p className="text-sm">Select a colleague to start a private conversation.</p>
              <p className="text-[11px]">
                Messages are visible only to participants.
              </p>
            </div>
          ) : (
            <>
              <div className="border-b border-border/60 pb-2 mb-3">
                <p className="text-sm font-semibold text-foreground">
                  Conversation with {selectedPeer.full_name}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Private — not a formal approval or report.
                </p>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2 max-h-[400px] pr-1">
                {loading ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Loading messages…
                  </p>
                ) : messages.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No messages yet. Say hello.
                  </p>
                ) : (
                  messages.map((m) => {
                    const mine = m.sender_staff_id === staffId;
                    return (
                      <div
                        key={m.id}
                        className={`max-w-[78%] rounded-lg px-3 py-2 text-sm ${
                          mine
                            ? "bg-primary text-primary-foreground ml-auto"
                            : "bg-muted text-foreground"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.body}</p>
                        <p className="text-[10px] opacity-70 mt-1">
                          {new Date(m.created_at).toLocaleString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="border-t border-border/60 pt-3 flex gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !sendDisabled) void send();
                  }}
                  placeholder="Type a message…"
                  className="flex-1 h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <PrimaryButton onClick={send} disabled={sendDisabled}>
                  <Send className="w-4 h-4" /> Send
                </PrimaryButton>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}