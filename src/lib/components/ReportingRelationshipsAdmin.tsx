/**
 * ReportingRelationshipsAdmin — Super Admin panel for configuring
 * all three EMIS reporting channels:
 *
 *  HR Administrative  — who submits HR info to the HR Lead
 *  Operational        — who reports operationally to which department lead
 *  Executive          — which dept leads report to the Executive Lead
 *
 * This panel implements Section 4-F and Section 8 of the EMIS reporting spec.
 * Every reporting relationship is configurable here with no code changes.
 */
import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, PrimaryButton, SecondaryButton } from "./ui-primitives";
import {
  Network,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type {
  AdminReportingRelationship,
  ReportingCategory,
} from "../types/reporting-framework";
import { CATEGORY_LABELS } from "../types/reporting-framework";

// ── Types ─────────────────────────────────────────────────────────────────────

interface StaffEntry {
  staff_id: string;
  full_name: string;
  position: string;
  department_code: string | null;
  department_name: string | null;
}

function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: string }).message);
  return "An error occurred.";
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function loadRelationships(): Promise<AdminReportingRelationship[]> {
  const { data, error } = await (supabase.rpc as any)("emis_admin_reporting_relationships");
  if (error) throw error;
  return data as unknown as AdminReportingRelationship[];
}

async function loadStaff(): Promise<StaffEntry[]> {
  const { data, error } = await supabase
    .from("emis_staff")
    .select("staff_id, full_name, position, department_code, department_name")
    .eq("status", "active")
    .order("full_name");
  if (error) throw error;
  return (data ?? []) as StaffEntry[];
}

async function saveRelationship(payload: Record<string, unknown>) {
  const { error } = await (supabase.rpc as any)("emis_reporting_save", {
    p_action: "relationship.add",
    p_data: payload,
  });
  if (error) throw error;
}

async function removeRelationship(id: string) {
  const { error } = await (supabase.rpc as any)("emis_reporting_save", {
    p_action: "relationship.remove",
    p_data: { id },
  });
  if (error) throw error;
}

// ── Add form ──────────────────────────────────────────────────────────────────

function AddRelationshipForm({
  staff,
  onDone,
}: {
  staff: StaffEntry[];
  onDone: () => void;
}) {
  const [reporterId, setReporterId] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [category, setCategory] = useState<ReportingCategory>("operational");
  const [deptCode, setDeptCode] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handle = async () => {
    setErr("");
    if (!reporterId || !recipientId) {
      setErr("Both reporter and recipient are required.");
      return;
    }
    if (reporterId === recipientId) {
      setErr("Reporter and recipient must be different people.");
      return;
    }
    setBusy(true);
    try {
      await saveRelationship({
        reporter_staff_id: reporterId,
        recipient_staff_id: recipientId,
        category,
        department_code: deptCode || null,
        notes: notes.trim(),
      });
      onDone();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const StaffOption = ({ s }: { s: StaffEntry }) => (
    <option value={s.staff_id}>
      {s.full_name} — {s.position}
      {s.department_name ? ` (${s.department_name})` : ""}
    </option>
  );

  return (
    <div className="p-4 border border-border rounded-xl bg-card space-y-4">
      <p className="text-sm font-semibold">Add Reporting Relationship</p>
      {err && <p className="text-sm text-destructive">{err}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Reporter (submitting party) *</label>
          <select
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={reporterId}
            onChange={(e) => setReporterId(e.target.value)}
          >
            <option value="">— select staff member —</option>
            {staff.map((s) => (
              <StaffOption key={s.staff_id} s={s} />
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Recipient (reviewing party) *</label>
          <select
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
          >
            <option value="">— select lead / recipient —</option>
            {staff.map((s) => (
              <StaffOption key={s.staff_id} s={s} />
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Reporting Channel *</label>
          <select
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={category}
            onChange={(e) => setCategory(e.target.value as ReportingCategory)}
          >
            <option value="hr">HR Administrative</option>
            <option value="operational">Operational / Departmental</option>
            <option value="executive">Executive</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Department Code (optional)</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={deptCode}
            onChange={(e) => setDeptCode(e.target.value.toUpperCase())}
            placeholder="e.g. VLC, FINANCE"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Notes (optional)</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Direct report — approved Nov 2026"
          />
        </div>
      </div>

      <div className="p-3 rounded-lg bg-muted/50 text-xs text-muted-foreground">
        <strong>Channel guide:</strong>
        <ul className="mt-1 space-y-0.5 list-disc list-inside">
          <li>
            <strong>HR Administrative</strong> — reporter submits scope of work, attendance, leave,
            and HR documentation to the recipient.
          </li>
          <li>
            <strong>Operational</strong> — reporter submits departmental activity reports to the
            recipient (e.g. Technical Lead → VLC Lead).
          </li>
          <li>
            <strong>Executive</strong> — reporter (a dept lead) submits consolidated reports to the
            Executive Lead. Only configure for authorised department heads.
          </li>
        </ul>
      </div>

      <div className="flex gap-2 justify-end">
        <SecondaryButton onClick={onDone} disabled={busy}>Cancel</SecondaryButton>
        <PrimaryButton onClick={handle} disabled={busy}>
          <Plus className="w-4 h-4" />
          Add Relationship
        </PrimaryButton>
      </div>
    </div>
  );
}

// ── Relationship row ──────────────────────────────────────────────────────────

const CATEGORY_COLORS: Record<string, string> = {
  hr: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  operational: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  executive: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
};

function RelationshipRow({
  rel,
  onRemove,
}: {
  rel: AdminReportingRelationship;
  onRemove: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const handleRemove = async () => {
    setBusy(true);
    try {
      await removeRelationship(rel.id);
      onRemove();
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  return (
    <div
      className={`p-3 border rounded-xl bg-card flex items-start gap-3 flex-wrap transition-colors ${
        rel.is_active ? "border-border" : "border-border opacity-50"
      }`}
    >
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${CATEGORY_COLORS[rel.category] ?? "bg-muted text-muted-foreground"}`}
          >
            {CATEGORY_LABELS[rel.category] ?? rel.category}
          </span>
          {!rel.is_active && (
            <span className="text-[11px] text-muted-foreground">(inactive)</span>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <div className="font-medium">{rel.reporter.name}</div>
          <span className="text-muted-foreground text-xs">({rel.reporter.position})</span>
          <span className="text-muted-foreground">→</span>
          <div className="font-medium">{rel.recipient.name}</div>
          <span className="text-muted-foreground text-xs">({rel.recipient.position})</span>
        </div>
        {(rel.department_code || rel.notes) && (
          <p className="text-xs text-muted-foreground">
            {rel.department_code ? `Dept: ${rel.department_code}` : ""}
            {rel.department_code && rel.notes ? " · " : ""}
            {rel.notes}
          </p>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {!rel.is_active ? (
          <span className="text-xs text-muted-foreground px-2">Deactivated</span>
        ) : confirm ? (
          <>
            <button
              onClick={handleRemove}
              disabled={busy}
              className="p-1.5 rounded-md text-destructive hover:bg-destructive/10 transition-colors"
              title="Confirm deactivate"
            >
              <CheckCircle2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setConfirm(false)}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-muted transition-colors"
              title="Cancel"
            >
              <XCircle className="w-4 h-4" />
            </button>
          </>
        ) : (
          <button
            onClick={() => setConfirm(true)}
            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            title="Deactivate relationship"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function ReportingRelationshipsAdmin() {
  const [rels, setRels] = useState<AdminReportingRelationship[]>([]);
  const [staff, setStaff] = useState<StaffEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [filterCat, setFilterCat] = useState<string>("all");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const [r, s] = await Promise.all([loadRelationships(), loadStaff()]);
      setRels(r);
      setStaff(s);
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const done = async () => {
    setShowAdd(false);
    await load();
  };

  const filtered = rels.filter(
    (r) => filterCat === "all" || r.category === filterCat,
  );

  const counts = {
    all: rels.length,
    hr: rels.filter((r) => r.category === "hr").length,
    operational: rels.filter((r) => r.category === "operational").length,
    executive: rels.filter((r) => r.category === "executive").length,
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reporting Relationships"
        description="Configure who reports to whom across HR, operational, and executive channels"
        icon={Network}
        actions={
          <div className="flex gap-2">
            <SecondaryButton onClick={load} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </SecondaryButton>
            <PrimaryButton onClick={() => setShowAdd(true)}>
              <Plus className="w-4 h-4" />
              Add Relationship
            </PrimaryButton>
          </div>
        }
      />

      {err && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
          {err}
        </div>
      )}

      {showAdd && (
        <AddRelationshipForm staff={staff} onDone={done} />
      )}

      {/* Filter tabs */}
      <div className="flex gap-1 flex-wrap">
        {(["all", "hr", "operational", "executive"] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCat(cat)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filterCat === cat
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {cat === "all" ? "All" : CATEGORY_LABELS[cat]}
            <span className="ml-1.5 text-[11px] opacity-70">({counts[cat]})</span>
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {loading ? (
          <div className="flex justify-center py-8">
            <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No reporting relationships configured yet. Add the first one above.
          </p>
        ) : (
          filtered.map((r) => (
            <RelationshipRow key={r.id} rel={r} onRemove={load} />
          ))
        )}
      </div>

      <div className="p-4 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground space-y-2">
        <p className="font-semibold text-foreground">Configuration Notes</p>
        <ul className="space-y-1 list-disc list-inside">
          <li>
            Deactivating a relationship does not delete historical reports. It only prevents new
            submissions through that route.
          </li>
          <li>
            A staff member can hold multiple reporting routes (e.g. HR + Operational). These are
            independent channels.
          </li>
          <li>
            Authorized direct reporting from a Team Lead to the Executive Lead requires an explicit
            "executive" relationship configured here.
          </li>
          <li>
            Changes take effect immediately. The reporter will see their updated routes on next
            login or page refresh.
          </li>
        </ul>
      </div>
    </div>
  );
}
