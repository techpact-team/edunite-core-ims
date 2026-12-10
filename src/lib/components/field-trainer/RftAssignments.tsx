/**
 * Regional Field Trainer — Application 7: Regional Assignments.
 *
 * National Coordinators create and manage regional field assignments
 * (regions, districts, communities, training locations, responsible trainers
 * and deadlines). Regional Field Trainers see the assignments allocated to
 * them. Records persist in Cloud; RLS grants the NC full access and each
 * trainer read access to their own assignments.
 */
import { useMemo, useState } from "react";
import { MapPin, Plus, Eye, Save, CheckCircle2, XCircle, Clock } from "lucide-react";
import {
  Field,
  inputCls,
  insertRecord,
  updateRecordByKey,
  Modal,
  PageHeader,
  StatusBadge,
  TABLES,
  useRecords,
  formatDate,
  formatDateTime,
  type FieldTrainerContextValue,
  type RegionalAssignment,
} from "./RftShared";
import { toast } from "sonner";

const STATUS_MAP: Record<string, string> = {
  active: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400",
  completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  cancelled: "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400",
};

export function RftAssignments({ ctx }: { ctx: FieldTrainerContextValue }) {
  const { rows, loading, error, reload } = useRecords<RegionalAssignment>(
    TABLES.assignments,
    "created_at",
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RegionalAssignment | null>(null);
  const [detail, setDetail] = useState<RegionalAssignment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isNC = ctx.isNationalCoordinator;

  const visibleRows = useMemo(() => {
    if (isNC) return rows;
    return rows.filter(
      (a) => a.responsible_trainer_staff_id && a.responsible_trainer_staff_id === ctx.staffId,
    );
  }, [rows, isNC, ctx.staffId]);

  const setStatus = async (a: RegionalAssignment, status: RegionalAssignment["status"]) => {
    try {
      await updateRecordByKey(TABLES.assignments, "assignment_id", a.assignment_id, { status });
      toast.success(`Assignment marked ${status}.`);
      void reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update the assignment.");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={isNC ? "Regional Assignment Management" : "My Field Assignments"}
        description={
          isNC
            ? "Assign regions, districts, communities and training locations to regional field trainers."
            : "Field assignments allocated to you by the National Coordinator."
        }
        icon={MapPin}
        actions={
          isNC ? (
            <button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" /> New Assignment
            </button>
          ) : undefined
        }
      />

      {loading && <p className="text-sm text-muted-foreground">Loading assignments…</p>}
      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}
      {!loading && !error && visibleRows.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center space-y-1">
          <MapPin className="w-8 h-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-semibold text-foreground">
            {isNC ? "No regional assignments created yet" : "No assignments allocated to you yet"}
          </p>
          <p className="text-xs text-muted-foreground">
            {isNC
              ? "Create an assignment to allocate a region or field activity to a trainer."
              : "Assignments made by the National Coordinator will appear here."}
          </p>
        </div>
      )}

      {!loading && !error && visibleRows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-semibold">Reference</th>
                <th className="text-left px-3 py-2 font-semibold">Region / District</th>
                <th className="text-left px-3 py-2 font-semibold">Community / Location</th>
                <th className="text-left px-3 py-2 font-semibold">Field Assignment</th>
                <th className="text-left px-3 py-2 font-semibold">Trainer</th>
                <th className="text-left px-3 py-2 font-semibold">Deadline</th>
                <th className="text-left px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visibleRows.map((a) => {
                const overdue =
                  a.status === "active" &&
                  a.assignment_deadline &&
                  new Date(a.assignment_deadline) < new Date();
                return (
                  <tr key={a.assignment_id} className="hover:bg-muted/20">
                    <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground">
                      {a.reference}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {[a.region, a.district].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {[a.community, a.training_location].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground max-w-[220px] truncate">
                      {a.field_assignment || "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {a.responsible_trainer_name || "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      <span className={overdue ? "text-rose-600 font-semibold" : ""}>
                        {formatDate(a.assignment_deadline)}
                        {overdue ? " · overdue" : ""}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={a.status} map={STATUS_MAP} />
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {isNC && a.status === "active" && (
                          <>
                            <button
                              onClick={() => setStatus(a, "completed")}
                              title="Mark completed"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                            </button>
                            <button
                              onClick={() => setStatus(a, "cancelled")}
                              title="Cancel assignment"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Cancel
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => setDetail(a)}
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {isNC && (
        <AssignmentForm
          open={formOpen}
          onClose={() => setFormOpen(false)}
          ctx={ctx}
          editing={editing}
          submitting={submitting}
          setSubmitting={setSubmitting}
          onSaved={() => {
            setFormOpen(false);
            void reload();
          }}
        />
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title="Assignment Details" wide>
        {detail && <AssignmentDetail a={detail} />}
      </Modal>
    </div>
  );
}

function AssignmentForm({
  open,
  onClose,
  ctx,
  editing,
  submitting,
  setSubmitting,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  ctx: FieldTrainerContextValue;
  editing: RegionalAssignment | null;
  submitting: boolean;
  setSubmitting: (b: boolean) => void;
  onSaved: () => void;
}) {
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [community, setCommunity] = useState("");
  const [trainingLocation, setTrainingLocation] = useState("");
  const [fieldAssignment, setFieldAssignment] = useState("");
  const [trainerStaffId, setTrainerStaffId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [notes, setNotes] = useState("");

  // Seed fields when editing changes.
  useMemo(() => {
    setRegion(editing?.region ?? "");
    setDistrict(editing?.district ?? "");
    setCommunity(editing?.community ?? "");
    setTrainingLocation(editing?.training_location ?? "");
    setFieldAssignment(editing?.field_assignment ?? "");
    setTrainerStaffId(editing?.responsible_trainer_staff_id ?? "");
    setDeadline(editing?.assignment_deadline ?? "");
    setNotes(editing?.notes ?? "");
  }, [editing]);

  const buildRow = () => {
    const trainer = ctx.trainers.find((t) => t.staffId === trainerStaffId);
    return {
      region: region.trim(),
      district: district.trim(),
      community: community.trim(),
      training_location: trainingLocation.trim(),
      field_assignment: fieldAssignment.trim(),
      responsible_trainer_staff_id: trainerStaffId || null,
      responsible_trainer_name: trainer?.name ?? "",
      assignment_deadline: deadline || null,
      notes: notes.trim(),
    };
  };

  const save = async () => {
    if (!region.trim()) {
      toast.error("Region is required.");
      return;
    }
    if (!fieldAssignment.trim()) {
      toast.error("Field assignment description is required.");
      return;
    }
    setSubmitting(true);
    try {
      if (editing) {
        await updateRecordByKey(
          TABLES.assignments,
          "assignment_id",
          editing.assignment_id,
          buildRow(),
        );
        toast.success("Assignment updated.");
      } else {
        await insertRecord(TABLES.assignments, {
          reference: makeAssignmentRef(),
          status: "active",
          ...buildRow(),
        });
        toast.success("Assignment created and allocated.");
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the assignment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Edit Assignment" : "New Regional Assignment"}
      wide
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Region" required>
          <input className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)} />
        </Field>
        <Field label="District">
          <input
            className={inputCls}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          />
        </Field>
        <Field label="Community">
          <input
            className={inputCls}
            value={community}
            onChange={(e) => setCommunity(e.target.value)}
          />
        </Field>
        <Field label="Training Location">
          <input
            className={inputCls}
            value={trainingLocation}
            onChange={(e) => setTrainingLocation(e.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Field Assignment / Activity" required>
            <textarea
              className={inputCls}
              rows={2}
              value={fieldAssignment}
              onChange={(e) => setFieldAssignment(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Responsible Trainer" required>
          <select
            className={inputCls}
            value={trainerStaffId}
            onChange={(e) => setTrainerStaffId(e.target.value)}
          >
            <option value="">Select a regional field trainer…</option>
            {ctx.trainers.map((t) => (
              <option key={t.staffId} value={t.staffId}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Assignment Deadline">
          <input
            type="date"
            className={inputCls}
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Notes">
            <textarea
              className={inputCls}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-border">
        <button
          onClick={save}
          disabled={submitting}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <Save className="w-4 h-4" /> {editing ? "Update Assignment" : "Create Assignment"}
        </button>
      </div>
    </Modal>
  );
}

function AssignmentDetail({ a }: { a: RegionalAssignment }) {
  return (
    <div className="space-y-3 text-sm">
      <Row label="Reference" value={a.reference} mono />
      <Row label="Region" value={a.region || "—"} />
      <Row label="District" value={a.district || "—"} />
      <Row label="Community" value={a.community || "—"} />
      <Row label="Training Location" value={a.training_location || "—"} />
      <Row label="Field Assignment" value={a.field_assignment || "—"} />
      <Row label="Responsible Trainer" value={a.responsible_trainer_name || "—"} />
      <Row label="Deadline" value={formatDate(a.assignment_deadline)} />
      <Row label="Status" value={<StatusBadge status={a.status} map={STATUS_MAP} />} />
      <Row label="Notes" value={a.notes || "—"} />
      <Row label="Created" value={formatDateTime(a.created_at)} />
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-2 py-1 border-b border-border/60">
      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
        {label}
      </span>
      <span className={`col-span-2 text-foreground ${mono ? "font-mono text-[11px]" : ""}`}>
        {value}
      </span>
    </div>
  );
}

function makeAssignmentRef(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(Math.random() * 1e6)
    .toString(36)
    .toUpperCase()
    .padStart(4, "0");
  return `RA-${stamp}-${rand}`;
}
