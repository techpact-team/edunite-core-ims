/**
 * Supplier register: contact and registration details, documents, purchase history and performance.
 */
import { useMemo, useState, type FormEvent } from "react";
import { Plus, Star } from "lucide-react";
import type { OpsSupplier, OpsDoc } from "./opsTypes";
import { SUPPLIER_STATUSES } from "./opsTypes";
import {
  dbWrite,
  db,
  formatDate,
  labelOf,
  money,
  nullIfEmpty,
  numOrNull,
  type OpsWorkspace,
} from "./opsData";
import {
  btnGhost,
  btnPrimary,
  cardCls,
  DocList,
  DocUploader,
  FormGrid,
  inputCls,
  Labeled,
  Modal,
  Notice,
  OpsTable,
  useOpsAction,
} from "./opsUi";
import { StatusBadge } from "../ui-primitives";

export function OpsSuppliers({ ws, reload }: { ws: OpsWorkspace; reload: () => Promise<void> }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<OpsSupplier | "new" | null>(null);
  const canManage = ws.me.isManager;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ws.suppliers.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.services.toLowerCase().includes(q) ||
        s.reference.toLowerCase().includes(q),
    );
  }, [ws.suppliers, query]);

  const selected = ws.suppliers.find((s) => s.id === selectedId) ?? null;

  return (
    <div className="space-y-4">
      <div className={`${cardCls} p-4 space-y-3`}>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
          <input
            className={`${inputCls} sm:max-w-xs`}
            placeholder="Search name, service or reference"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {canManage && (
            <button type="button" className={btnPrimary} onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Add supplier
            </button>
          )}
        </div>
        <OpsTable
          empty="No suppliers recorded yet."
          headers={[
            "Reference",
            "Supplier",
            "Services / products",
            "Contact",
            "Status",
            "Rating",
            "",
          ]}
          rows={rows.map((s) => [
            <span key="r" className="font-mono text-xs font-semibold text-primary">
              {s.reference}
            </span>,
            <button
              key="n"
              type="button"
              className="text-left font-medium hover:underline"
              onClick={() => setSelectedId(s.id)}
            >
              {s.name}
            </button>,
            s.services || "—",
            s.contact_person ?? s.phone ?? s.email ?? "—",
            <StatusBadge key="s" status={labelOf(SUPPLIER_STATUSES, s.status)} />,
            s.performance_rating ? <Rating key="r2" value={s.performance_rating} /> : "—",
            canManage ? (
              <button
                key="e"
                type="button"
                className="text-xs font-semibold text-primary hover:underline"
                onClick={() => setEditing(s)}
              >
                Edit
              </button>
            ) : (
              ""
            ),
          ])}
        />
      </div>

      {selected && (
        <SupplierHistory supplier={selected} ws={ws} onClose={() => setSelectedId(null)} />
      )}

      {editing && (
        <SupplierForm
          ws={ws}
          supplier={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
    </div>
  );
}

function Rating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
      <Star className="h-3.5 w-3.5 fill-primary text-primary" /> {value.toFixed(1)}
    </span>
  );
}

function SupplierHistory({
  supplier,
  ws,
  onClose,
}: {
  supplier: OpsSupplier;
  ws: OpsWorkspace;
  onClose: () => void;
}) {
  const purchases = ws.procurement.filter((p) => p.supplier_id === supplier.id);
  const contracts = ws.contracts.filter((c) => c.supplier_id === supplier.id);
  const spend = purchases
    .filter(
      (p) =>
        p.stage === "paid" || p.stage === "payment_processing" || p.stage === "invoice_submitted",
    )
    .reduce((s, p) => s + Number(p.invoice_amount ?? p.purchase_order_value ?? 0), 0);

  return (
    <div className={`${cardCls} p-4 space-y-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 text-sm">
          <div className="font-mono text-xs font-semibold text-primary">{supplier.reference}</div>
          <h3 className="text-base font-bold text-foreground">{supplier.name}</h3>
          <p className="text-muted-foreground">{supplier.services || "No services recorded."}</p>
          <p className="text-xs text-muted-foreground">
            {[supplier.contact_person, supplier.phone, supplier.email, supplier.address]
              .filter(Boolean)
              .join(" · ") || "No contact details."}
          </p>
          <p className="text-xs text-muted-foreground">
            Registration: {supplier.registration_number ?? "—"}{" "}
            {supplier.registration_body ? `(${supplier.registration_body})` : ""} · Tax no.:{" "}
            {supplier.tax_number ?? "—"}
          </p>
          {supplier.performance_notes && (
            <p className="text-xs text-foreground">Performance: {supplier.performance_notes}</p>
          )}
        </div>
        <button type="button" className={btnGhost} onClick={onClose}>
          Close
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Documents
          </h4>
          <DocList docs={supplier.documents} />
        </div>
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Spend (invoiced / ordered)
          </h4>
          <p className="text-lg font-bold text-foreground">{money(spend)}</p>
          <p className="text-xs text-muted-foreground">{contracts.length} linked contract(s)</p>
        </div>
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Performance
          </h4>
          <p className="text-sm text-foreground">
            {supplier.performance_rating
              ? `${supplier.performance_rating.toFixed(1)} / 5`
              : "Not yet rated"}
          </p>
        </div>
      </div>
      <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
        Previous purchases
      </h4>
      <OpsTable
        empty="No procurement has been made with this supplier yet."
        headers={["Reference", "Title", "Purchase order", "Stage", "Amount", "Date"]}
        rows={purchases.map((p) => [
          <span key="r" className="font-mono text-xs">
            {p.reference}
          </span>,
          p.title,
          p.purchase_order_no ?? "—",
          labelOf([{ value: p.stage, label: p.stage.replace(/_/g, " ") }], p.stage),
          money(p.invoice_amount ?? p.purchase_order_value ?? p.estimated_cost, p.currency),
          formatDate(p.created_at.slice(0, 10)),
        ])}
      />
    </div>
  );
}

function SupplierForm({
  ws,
  supplier,
  onClose,
  onSaved,
}: {
  ws: OpsWorkspace;
  supplier: OpsSupplier | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [f, setF] = useState({
    name: supplier?.name ?? "",
    contact_person: supplier?.contact_person ?? "",
    email: supplier?.email ?? "",
    phone: supplier?.phone ?? "",
    address: supplier?.address ?? "",
    services: supplier?.services ?? "",
    registration_number: supplier?.registration_number ?? "",
    registration_body: supplier?.registration_body ?? "",
    tax_number: supplier?.tax_number ?? "",
    status: supplier?.status ?? "active",
    rating: supplier?.performance_rating ? String(supplier.performance_rating) : "",
    performance_notes: supplier?.performance_notes ?? "",
  });
  const [docs, setDocs] = useState<OpsDoc[]>(supplier?.documents ?? []);
  const { busy, flash, run } = useOpsAction(onSaved);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(
      async () => {
        const payload = {
          name: f.name.trim(),
          contact_person: nullIfEmpty(f.contact_person),
          email: nullIfEmpty(f.email),
          phone: nullIfEmpty(f.phone),
          address: nullIfEmpty(f.address),
          services: f.services.trim(),
          registration_number: nullIfEmpty(f.registration_number),
          registration_body: nullIfEmpty(f.registration_body),
          tax_number: nullIfEmpty(f.tax_number),
          status: f.status,
          performance_rating: numOrNull(f.rating),
          performance_notes: nullIfEmpty(f.performance_notes),
          documents: docs,
        };
        const ok = supplier
          ? await dbWrite(db.from("ops_suppliers").update(payload).eq("id", supplier.id))
          : await dbWrite(
              db.from("ops_suppliers").insert({ ...payload, created_by_name: ws.me.name || null }),
            );
        if (!ok) throw new Error("The supplier could not be saved.");
        onClose();
      },
      supplier ? "Supplier updated." : "Supplier added.",
    );
  };

  return (
    <Modal
      title={supplier ? `Edit ${supplier.name}` : "Add supplier"}
      description="Reference numbers are assigned once and never change."
      onClose={onClose}
      wide
    >
      <form onSubmit={submit} className="space-y-3">
        <FormGrid>
          <Labeled label="Supplier name" required span>
            <input className={inputCls} required value={f.name} onChange={set("name")} />
          </Labeled>
          <Labeled label="Contact person">
            <input className={inputCls} value={f.contact_person} onChange={set("contact_person")} />
          </Labeled>
          <Labeled label="Phone">
            <input className={inputCls} value={f.phone} onChange={set("phone")} />
          </Labeled>
          <Labeled label="Email">
            <input type="email" className={inputCls} value={f.email} onChange={set("email")} />
          </Labeled>
          <Labeled label="Address">
            <input className={inputCls} value={f.address} onChange={set("address")} />
          </Labeled>
          <Labeled label="Services or products supplied" span>
            <textarea rows={2} className={inputCls} value={f.services} onChange={set("services")} />
          </Labeled>
          <Labeled label="Registration number">
            <input
              className={inputCls}
              value={f.registration_number}
              onChange={set("registration_number")}
            />
          </Labeled>
          <Labeled label="Registration body">
            <input
              className={inputCls}
              value={f.registration_body}
              onChange={set("registration_body")}
              placeholder="e.g. Companies registry"
            />
          </Labeled>
          <Labeled label="Tax number">
            <input className={inputCls} value={f.tax_number} onChange={set("tax_number")} />
          </Labeled>
          <Labeled label="Status">
            <select className={inputCls} value={f.status} onChange={set("status")}>
              {SUPPLIER_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Performance rating (1–5)">
            <input
              type="number"
              min={1}
              max={5}
              step="0.5"
              className={inputCls}
              value={f.rating}
              onChange={set("rating")}
            />
          </Labeled>
          <Labeled label="Performance notes">
            <input
              className={inputCls}
              value={f.performance_notes}
              onChange={set("performance_notes")}
            />
          </Labeled>
        </FormGrid>
        <DocUploader
          folder="suppliers"
          docs={docs}
          onChange={setDocs}
          label="Registration certificate, tax clearance, catalogue"
        />
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            Save supplier
          </button>
        </div>
      </form>
    </Modal>
  );
}
