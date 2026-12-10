/**
 * Inventory: office supplies, equipment and consumables with stock movements,
 * minimum levels and reorder notifications.
 */
import { useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, Plus, PackagePlus } from "lucide-react";
import type { OpsItem } from "./opsTypes";
import { DEPARTMENT_OPTIONS, INVENTORY_CATEGORIES, MOVEMENT_TYPES } from "./opsTypes";
import {
  dbWrite,
  db,
  formatDateTime,
  labelOf,
  money,
  nullIfEmpty,
  numOrNull,
  todayIso,
  type OpsWorkspace,
} from "./opsData";
import {
  btnGhost,
  btnPrimary,
  cardCls,
  FormGrid,
  inputCls,
  Labeled,
  Modal,
  Notice,
  OpsTable,
  useOpsAction,
} from "./opsUi";
import { Metric } from "./opsUi";

export function OpsInventory({ ws, reload }: { ws: OpsWorkspace; reload: () => Promise<void> }) {
  const [catFilter, setCatFilter] = useState("");
  const [adding, setAdding] = useState(false);
  const [moveFor, setMoveFor] = useState<OpsItem | null>(null);
  const canManage = ws.me.isManager;

  const items = useMemo(
    () => ws.items.filter((i) => !catFilter || i.category === catFilter),
    [ws.items, catFilter],
  );
  const lowStock = ws.items.filter((i) => i.reorder_alert);
  const stockValue = ws.items.reduce(
    (s, i) => s + i.quantity_on_hand * Number(i.unit_cost || 0),
    0,
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Metric label="Stock lines" value={ws.items.length} />
        <Metric label="Stock value" value={money(stockValue)} />
        <Metric label="Reorder alerts" value={lowStock.length} hint="At or below minimum" />
        <Metric label="Movements recorded" value={ws.movements.length} />
      </div>

      {lowStock.length > 0 && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-destructive">
            <AlertTriangle className="h-4 w-4" /> Reorder notifications
          </h3>
          <ul className="mt-2 space-y-1 text-sm text-foreground">
            {lowStock.map((i) => (
              <li key={i.id} className="flex flex-wrap justify-between gap-2">
                <span>
                  <span className="font-mono text-xs text-primary">{i.item_code}</span> {i.name} —{" "}
                  {i.quantity_on_hand} {i.unit} left (minimum {i.minimum_stock})
                </span>
                <span className="text-xs text-muted-foreground">
                  Suggested order:{" "}
                  {Math.max(i.minimum_stock * 2 - i.quantity_on_hand, i.minimum_stock)} {i.unit}
                  {i.reorder_alerted_at ? ` · flagged ${formatDateTime(i.reorder_alerted_at)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={`${cardCls} p-4 space-y-3`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <select
            className={`${inputCls} w-auto`}
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
          >
            <option value="">All categories</option>
            {INVENTORY_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          {canManage && (
            <button type="button" className={btnPrimary} onClick={() => setAdding(true)}>
              <Plus className="h-4 w-4" /> Add stock item
            </button>
          )}
        </div>
        <OpsTable
          empty="No stock items yet."
          headers={[
            "Code",
            "Item",
            "Category",
            "On hand",
            "Minimum",
            "Unit cost",
            "Location",
            "Status",
            "",
          ]}
          rows={items.map((i) => [
            <span key="c" className="font-mono text-xs font-semibold text-primary">
              {i.item_code}
            </span>,
            i.name,
            labelOf(INVENTORY_CATEGORIES, i.category),
            <span key="q" className="font-semibold tabular-nums">
              {i.quantity_on_hand} {i.unit}
            </span>,
            `${i.minimum_stock} ${i.unit}`,
            money(i.unit_cost),
            i.location ?? "—",
            i.reorder_alert ? (
              <span
                key="s"
                className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive"
              >
                Reorder
              </span>
            ) : (
              <span
                key="s"
                className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary"
              >
                In stock
              </span>
            ),
            canManage ? (
              <button
                key="m"
                type="button"
                className="text-xs font-semibold text-primary hover:underline"
                onClick={() => setMoveFor(i)}
              >
                <PackagePlus className="inline h-3 w-3" /> Record movement
              </button>
            ) : (
              ""
            ),
          ])}
        />
      </div>

      <div className={`${cardCls} p-4 space-y-3`}>
        <h3 className="text-sm font-bold text-foreground">Stock movements</h3>
        <OpsTable
          empty="No stock has been received, issued or adjusted yet."
          headers={[
            "Date",
            "Item",
            "Movement",
            "Quantity",
            "Balance after",
            "Counterparty / reason",
            "Recorded by",
          ]}
          rows={ws.movements.slice(0, 200).map((m) => {
            const item = ws.items.find((i) => i.id === m.item_id);
            return [
              formatDateTime(m.created_at),
              item?.name ?? "Removed item",
              labelOf(MOVEMENT_TYPES, m.movement_type),
              <span key="q" className="tabular-nums">
                {m.movement_type === "issued"
                  ? "-"
                  : m.movement_type === "adjustment" && m.quantity < 0
                    ? ""
                    : "+"}
                {Math.abs(m.quantity)}
              </span>,
              m.balance_after ?? "—",
              m.movement_type === "adjustment"
                ? (m.reason ?? "—")
                : (m.counterparty ?? m.reference ?? "—"),
              m.recorded_by_name ?? "—",
            ];
          })}
        />
      </div>

      {adding && <ItemForm ws={ws} onClose={() => setAdding(false)} onSaved={reload} />}
      {moveFor && (
        <MovementForm ws={ws} item={moveFor} onClose={() => setMoveFor(null)} onSaved={reload} />
      )}
    </div>
  );
}

function ItemForm({
  ws,
  onClose,
  onSaved,
}: {
  ws: OpsWorkspace;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [f, setF] = useState({
    name: "",
    category: "office_supplies",
    unit: "pcs",
    location: "",
    opening: "0",
    minimum: "0",
    unit_cost: "0",
  });
  const { busy, flash, run } = useOpsAction(onSaved);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const opening = numOrNull(f.opening) ?? 0;
      const ok = await dbWrite(
        db.from("ops_inventory_items").insert({
          name: f.name.trim(),
          category: f.category,
          unit: f.unit.trim() || "pcs",
          location: nullIfEmpty(f.location),
          minimum_stock: numOrNull(f.minimum) ?? 0,
          unit_cost: numOrNull(f.unit_cost) ?? 0,
          quantity_on_hand: 0,
          created_by_name: ws.me.name || null,
        }),
      );
      if (!ok) throw new Error("The item could not be saved.");
      if (opening > 0) {
        const { data: created } = await db
          .from("ops_inventory_items")
          .select("id")
          .eq("name", f.name.trim())
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (created?.id) {
          await dbWrite(
            db.from("ops_inventory_movements").insert({
              item_id: created.id,
              movement_type: "received",
              quantity: opening,
              reference: "Opening balance",
              recorded_by_name: ws.me.name || null,
            }),
          );
        }
      }
      onClose();
    }, "Stock item added.");
  };

  return (
    <Modal
      title="Add stock item"
      description="Item codes are generated and never change."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <FormGrid>
          <Labeled label="Item name" required span>
            <input className={inputCls} required value={f.name} onChange={set("name")} />
          </Labeled>
          <Labeled label="Category" required>
            <select className={inputCls} value={f.category} onChange={set("category")}>
              {INVENTORY_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Unit of measure">
            <input className={inputCls} value={f.unit} onChange={set("unit")} />
          </Labeled>
          <Labeled label="Opening quantity">
            <input
              type="number"
              min={0}
              className={inputCls}
              value={f.opening}
              onChange={set("opening")}
            />
          </Labeled>
          <Labeled label="Minimum stock level (reorder point)">
            <input
              type="number"
              min={0}
              className={inputCls}
              value={f.minimum}
              onChange={set("minimum")}
            />
          </Labeled>
          <Labeled label="Unit cost">
            <input
              type="number"
              min={0}
              step="0.01"
              className={inputCls}
              value={f.unit_cost}
              onChange={set("unit_cost")}
            />
          </Labeled>
          <Labeled label="Storage location">
            <input className={inputCls} value={f.location} onChange={set("location")} />
          </Labeled>
        </FormGrid>
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            Save item
          </button>
        </div>
      </form>
    </Modal>
  );
}

function MovementForm({
  ws,
  item,
  onClose,
  onSaved,
}: {
  ws: OpsWorkspace;
  item: OpsItem;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [type, setType] = useState("received");
  const [qty, setQty] = useState("");
  const [date, setDate] = useState(todayIso());
  const [counterparty, setCounterparty] = useState("");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [recipient, setRecipient] = useState("");
  const { busy, flash, run } = useOpsAction(onSaved);

  const quantity = numOrNull(qty) ?? 0;
  const preview =
    type === "received"
      ? item.quantity_on_hand + Math.abs(quantity)
      : type === "issued"
        ? item.quantity_on_hand - Math.abs(quantity)
        : item.quantity_on_hand + quantity;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (quantity === 0) return;
    void run(async () => {
      const recipientName = ws.staff.find((s) => s.staff_id === recipient)?.full_name ?? null;
      const ok = await dbWrite(
        db.from("ops_inventory_movements").insert({
          item_id: item.id,
          movement_type: type,
          quantity: type === "adjustment" ? quantity : Math.abs(quantity),
          movement_date: date,
          counterparty: type === "received" ? nullIfEmpty(counterparty) : recipientName,
          reference: nullIfEmpty(reference),
          reason: type === "adjustment" ? nullIfEmpty(reason) : null,
          recipient_staff_id: type === "issued" ? nullIfEmpty(recipient) : null,
          recorded_by_name: ws.me.name || null,
        }),
      );
      if (!ok) throw new Error("The movement could not be recorded.");
      onClose();
    }, "Stock movement recorded.");
  };

  return (
    <Modal
      title={`Record movement · ${item.name}`}
      description={`On hand: ${item.quantity_on_hand} ${item.unit}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <FormGrid>
          <Labeled label="Movement" required>
            <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
              {MOVEMENT_TYPES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled
            label={type === "adjustment" ? "Quantity change (use − to reduce)" : "Quantity"}
            required
          >
            <input
              type="number"
              className={inputCls}
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </Labeled>
          <Labeled label="Date" required>
            <input
              type="date"
              className={inputCls}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Labeled>
          {type === "received" && (
            <Labeled label="Supplier / source">
              <input
                className={inputCls}
                value={counterparty}
                onChange={(e) => setCounterparty(e.target.value)}
              />
            </Labeled>
          )}
          {type === "issued" && (
            <Labeled label="Issued to" span>
              <select
                className={inputCls}
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              >
                <option value="">Select employee or department use</option>
                {ws.staff.map((s) => (
                  <option key={s.staff_id} value={s.staff_id}>
                    {s.full_name}
                  </option>
                ))}
              </select>
            </Labeled>
          )}
          {type === "adjustment" && (
            <Labeled label="Reason for adjustment (required)" span>
              <input
                className={inputCls}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Stock count variance"
              />
            </Labeled>
          )}
          <Labeled label="Reference (delivery note, request)">
            <input
              className={inputCls}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </Labeled>
        </FormGrid>
        <p className="text-xs text-muted-foreground">
          Balance after this movement:{" "}
          <span
            className={preview < 0 ? "font-bold text-destructive" : "font-bold text-foreground"}
          >
            {preview} {item.unit}
          </span>
          {item.minimum_stock > 0 && preview <= item.minimum_stock && preview >= 0
            ? " · will trigger a reorder notification"
            : ""}
        </p>
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className={btnPrimary}
            disabled={busy || quantity === 0 || preview < 0}
          >
            Record movement
          </button>
        </div>
      </form>
    </Modal>
  );
}

export { DEPARTMENT_OPTIONS as INVENTORY_DEPARTMENTS };
