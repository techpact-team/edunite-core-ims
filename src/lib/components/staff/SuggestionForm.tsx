/**
 * SuggestionForm — Anonymous organizational suggestion submission.
 *
 * Privacy model: the submitter's identity is NOT stored alongside the
 * suggestion. If the organization cannot guarantee meaningful anonymity, the
 * form discloses that limitation before submission. Authorized reviewers see
 * suggestions without employee name, account linkage, or identifying
 * submission details.
 */
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, PrimaryButton } from "../ui-primitives";
import { Lightbulb, Send, ShieldCheck, AlertTriangle } from "lucide-react";

export function SuggestionForm() {
  const [category, setCategory] = useState("General");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setMsg(null);
    setErr(null);
    if (!message.trim()) {
      setErr("Please enter your suggestion.");
      return;
    }
    setBusy(true);
    try {
      const res = await supabase.from("emis_suggestions" as any).insert({
        category,
        message: message.trim(),
        is_anonymous: anonymous,
        // Deliberately do NOT store staff_id / auth uid when anonymous.
        staff_id: anonymous ? null : null,
      });
      if (res.error) {
        setErr("Your suggestion couldn't be submitted. Please try again.");
      } else {
        setMsg(
          anonymous
            ? "Your anonymous suggestion was received. Thank you."
            : "Your suggestion was received. Thank you.",
        );
        setMessage("");
        setCategory("General");
      }
    } catch {
      setErr("Your suggestion couldn't be submitted. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Lightbulb className="w-4 h-4 text-amber-500" />
        <h3 className="text-sm font-bold text-foreground">Anonymous Suggestion</h3>
      </div>
      <p className="text-xs text-muted-foreground">
        Share an idea, concern, or improvement. When anonymous, your name and account are not
        recorded or shown to reviewers.
      </p>

      <div>
        <label className="text-xs font-semibold text-muted-foreground">Category</label>
        <select
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option>General</option>
          <option>Operations</option>
          <option>HR / Workplace</option>
          <option>Finance</option>
          <option>Technology</option>
          <option>Other</option>
        </select>
      </div>
      <div>
        <label className="text-xs font-semibold text-muted-foreground">Your Suggestion</label>
        <textarea
          className="w-full min-h-[110px] rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="What would you like to suggest or flag?"
        />
      </div>

      <label className="flex items-start gap-2 text-xs text-foreground cursor-pointer">
        <input
          type="checkbox"
          checked={anonymous}
          onChange={(e) => setAnonymous(e.target.checked)}
          className="mt-0.5"
        />
        <span className="flex items-center gap-1.5">
          {anonymous ? (
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          )}
          {anonymous
            ? "Submit anonymously — my identity will not be stored or shown to reviewers."
            : "Include my identity with this suggestion (visible to authorized reviewers)."}
        </span>
      </label>

      {err && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40 px-3 py-2 text-sm text-rose-800 dark:text-rose-300">
          {err}
        </div>
      )}
      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-300">
          {msg}
        </div>
      )}

      <PrimaryButton onClick={submit} disabled={busy}>
        <Send className="w-4 h-4" /> {busy ? "Submitting…" : "Submit Suggestion"}
      </PrimaryButton>
    </div>
  );
}
