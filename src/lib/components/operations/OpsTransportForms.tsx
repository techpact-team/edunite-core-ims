/**
 * Forms for the vehicles & transport workspace: vehicles, allocation, drivers, trip requests,
 * trip decisions and completion, fuel and maintenance records.
 */
import { useState, type FormEvent } from "react";
import type { OpsVehicle, OpsDriver, OpsTrip } from "./opsTypes";
import {
  DEPARTMENT_OPTIONS,
  DRIVER_STATUSES,
  FUEL_TYPES,
  MAINTENANCE_STATUSES,
  MAINTENANCE_TYPES,
  VEHICLE_STATUSES,
  VEHICLE_TYPES,
} from "./opsTypes";
import { db, dbWrite, nullIfEmpty, numOrNull, todayIso, type OpsWorkspace } from "./opsData";
import {
  btnDanger,
  btnGhost,
  btnPrimary,
  FormGrid,
  inputCls,
  Labeled,
  Modal,
  Notice,
  useOpsAction,
} from "./opsUi";

const localNow = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
const toIso = (local: string) => (local ? new Date(local).toISOString() : null);

export function VehicleForm({
  ws,
  vehicle,
  onClose,
  onSaved,
}: {
  ws: OpsWorkspace;
  vehicle?: OpsVehicle | undefined;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [f, setF] = useState({
    registration_number: vehicle?.registration_number ?? "",
    make_model: vehicle?.make_model ?? "",
    vehicle_type: vehicle?.vehicle_type ?? "sedan",
    fuel_type: vehicle?.fuel_type ?? "petrol",
    status: vehicle?.status ?? "available",
    odometer_km: vehicle ? String(vehicle.odometer_km) : "0",
    insurance_expiry: vehicle?.insurance_expiry ?? "",
    next_service_date: vehicle?.next_service_date ?? "",
    next_service_km: vehicle?.next_service_km != null ? String(vehicle.next_service_km) : "",
  });
  const { busy, flash, run } = useOpsAction(onSaved);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const payload = {
        registration_number: f.registration_number.trim().toUpperCase(),
        make_model: f.make_model.trim(),
        vehicle_type: f.vehicle_type,
        fuel_type: f.fuel_type,
        status: f.status,
        odometer_km: numOrNull(f.odometer_km) ?? 0,
        insurance_expiry: f.insurance_expiry || null,
        next_service_date: f.next_service_date || null,
        next_service_km: numOrNull(f.next_service_km),
      };
      const ok = vehicle
        ? await dbWrite(db.from("ops_vehicles").update(payload).eq("id", vehicle.id))
        : await dbWrite(db.from("ops_vehicles").insert(payload));
      if (!ok) throw new Error("The vehicle could not be saved.");
      onClose();
    }, "Vehicle saved.");
  };

  return (
    <Modal
      title={vehicle ? "Edit vehicle" : "Add vehicle"}
      description="Registration numbers must be unique."
      onClose={onClose}
      wide
    >
      <form onSubmit={submit} className="space-y-3">
        <FormGrid>
          <Labeled label="Registration number" required>
            <input
              required
              className={inputCls}
              value={f.registration_number}
              onChange={set("registration_number")}
            />
          </Labeled>
          <Labeled label="Make & model" required>
            <input
              required
              className={inputCls}
              value={f.make_model}
              onChange={set("make_model")}
            />
          </Labeled>
          <Labeled label="Vehicle type">
            <select className={inputCls} value={f.vehicle_type} onChange={set("vehicle_type")}>
              {VEHICLE_TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Fuel type">
            <select className={inputCls} value={f.fuel_type} onChange={set("fuel_type")}>
              {FUEL_TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Status">
            <select className={inputCls} value={f.status} onChange={set("status")}>
              {VEHICLE_STATUSES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Odometer (km)">
            <input
              type="number"
              min={0}
              className={inputCls}
              value={f.odometer_km}
              onChange={set("odometer_km")}
            />
          </Labeled>
          <Labeled label="Insurance expiry">
            <input
              type="date"
              className={inputCls}
              value={f.insurance_expiry}
              onChange={set("insurance_expiry")}
            />
          </Labeled>
          <Labeled label="Next service date">
            <input
              type="date"
              className={inputCls}
              value={f.next_service_date}
              onChange={set("next_service_date")}
            />
          </Labeled>
          <Labeled label="Next service at (km)">
            <input
              type="number"
              min={0}
              className={inputCls}
              value={f.next_service_km}
              onChange={set("next_service_km")}
            />
          </Labeled>
        </FormGrid>
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            Save vehicle
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AllocateForm({
  ws,
  vehicle,
  onClose,
  onSaved,
}: {
  ws: OpsWorkspace;
  vehicle: OpsVehicle;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [f, setF] = useState({
    allocated_department: vehicle.allocated_department ?? "",
    allocated_to_name: vehicle.allocated_to_name ?? "",
    driver_id: vehicle.driver_id ?? "",
    status: vehicle.status,
  });
  const { busy, flash, run } = useOpsAction(onSaved);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const ok = await dbWrite(
        db
          .from("ops_vehicles")
          .update({
            allocated_department: nullIfEmpty(f.allocated_department),
            allocated_to_name: nullIfEmpty(f.allocated_to_name),
            driver_id: f.driver_id || null,
            status: f.status,
          })
          .eq("id", vehicle.id),
      );
      if (!ok) throw new Error("The allocation could not be saved.");
      onClose();
    }, "Allocation updated.");
  };

  return (
    <Modal
      title={`Allocate ${vehicle.registration_number}`}
      description={vehicle.make_model}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <FormGrid>
          <Labeled label="Allocated department">
            <select
              className={inputCls}
              value={f.allocated_department}
              onChange={set("allocated_department")}
            >
              <option value="">Pool / unallocated</option>
              {DEPARTMENT_OPTIONS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Responsible person">
            <input
              className={inputCls}
              value={f.allocated_to_name}
              onChange={set("allocated_to_name")}
            />
          </Labeled>
          <Labeled label="Assigned driver" span>
            <select className={inputCls} value={f.driver_id} onChange={set("driver_id")}>
              <option value="">No fixed driver</option>
              {ws.drivers
                .filter((d) => d.status === "active")
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.full_name}
                  </option>
                ))}
            </select>
          </Labeled>
          <Labeled label="Status" span>
            <select className={inputCls} value={f.status} onChange={set("status")}>
              {VEHICLE_STATUSES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Labeled>
        </FormGrid>
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            Save allocation
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function DriverForm({
  ws,
  driver,
  onClose,
  onSaved,
}: {
  ws: OpsWorkspace;
  driver?: OpsDriver | undefined;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [f, setF] = useState({
    full_name: driver?.full_name ?? "",
    staff_id: driver?.staff_id ?? "",
    phone: driver?.phone ?? "",
    license_number: driver?.license_number ?? "",
    license_class: driver?.license_class ?? "",
    license_expiry: driver?.license_expiry ?? "",
    status: driver?.status ?? "active",
    notes: driver?.notes ?? "",
  });
  const { busy, flash, run } = useOpsAction(onSaved);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const payload = {
        full_name: f.full_name.trim(),
        staff_id: nullIfEmpty(f.staff_id),
        phone: nullIfEmpty(f.phone),
        license_number: f.license_number.trim(),
        license_class: nullIfEmpty(f.license_class),
        license_expiry: f.license_expiry || null,
        status: f.status,
        notes: nullIfEmpty(f.notes),
      };
      const ok = driver
        ? await dbWrite(db.from("ops_drivers").update(payload).eq("id", driver.id))
        : await dbWrite(db.from("ops_drivers").insert(payload));
      if (!ok) throw new Error("The driver could not be saved.");
      onClose();
    }, "Driver saved.");
  };

  return (
    <Modal title={driver ? "Edit driver" : "Add driver"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <FormGrid>
          <Labeled label="Full name" required>
            <input required className={inputCls} value={f.full_name} onChange={set("full_name")} />
          </Labeled>
          <Labeled label="Linked staff member">
            <select
              className={inputCls}
              value={f.staff_id}
              onChange={(e) => {
                const s = ws.staff.find((x) => x.staff_id === e.target.value);
                setF((p) => ({
                  ...p,
                  staff_id: e.target.value,
                  full_name: s && !p.full_name ? s.full_name : p.full_name,
                }));
              }}
            >
              <option value="">External driver</option>
              {ws.staff.map((s) => (
                <option key={s.staff_id} value={s.staff_id}>
                  {s.full_name}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Licence number" required>
            <input
              required
              className={inputCls}
              value={f.license_number}
              onChange={set("license_number")}
            />
          </Labeled>
          <Labeled label="Licence class">
            <input className={inputCls} value={f.license_class} onChange={set("license_class")} />
          </Labeled>
          <Labeled label="Licence expiry">
            <input
              type="date"
              className={inputCls}
              value={f.license_expiry}
              onChange={set("license_expiry")}
            />
          </Labeled>
          <Labeled label="Phone">
            <input className={inputCls} value={f.phone} onChange={set("phone")} />
          </Labeled>
          <Labeled label="Status" span>
            <select className={inputCls} value={f.status} onChange={set("status")}>
              {DRIVER_STATUSES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Notes" span>
            <textarea rows={2} className={inputCls} value={f.notes} onChange={set("notes")} />
          </Labeled>
        </FormGrid>
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            Save driver
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function TripRequestForm({
  ws,
  onClose,
  onSaved,
}: {
  ws: OpsWorkspace;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [f, setF] = useState({
    purpose: "",
    destination: "",
    department_code: ws.staff.find((s) => s.staff_id === ws.me.staffId)?.department_code ?? "",
    departure_at: localNow(),
    return_at: "",
    passengers: "1",
  });
  const [localErr, setLocalErr] = useState<string | null>(null);
  const { busy, flash, run } = useOpsAction(onSaved);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (f.return_at && new Date(f.return_at) <= new Date(f.departure_at)) {
      setLocalErr("The return time must be after departure.");
      return;
    }
    setLocalErr(null);
    void run(async () => {
      const ok = await dbWrite(
        db.from("ops_trips").insert({
          purpose: f.purpose.trim(),
          destination: f.destination.trim(),
          department_code: nullIfEmpty(f.department_code),
          departure_at: toIso(f.departure_at),
          return_at: toIso(f.return_at),
          passengers: Math.max(1, Number(f.passengers) || 1),
          status: "requested",
          requested_by_staff_id: ws.me.staffId,
          requested_by_name: ws.me.name || null,
        }),
      );
      if (!ok) throw new Error("The trip request could not be submitted.");
      onClose();
    }, "Trip request submitted.");
  };

  return (
    <Modal
      title="Request a vehicle trip"
      description="Operations will allocate a vehicle and driver when approving."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <FormGrid>
          <Labeled label="Purpose" required span>
            <input required className={inputCls} value={f.purpose} onChange={set("purpose")} />
          </Labeled>
          <Labeled label="Destination" required span>
            <input
              required
              className={inputCls}
              value={f.destination}
              onChange={set("destination")}
            />
          </Labeled>
          <Labeled label="Departure" required>
            <input
              type="datetime-local"
              required
              className={inputCls}
              value={f.departure_at}
              onChange={set("departure_at")}
            />
          </Labeled>
          <Labeled label="Expected return">
            <input
              type="datetime-local"
              className={inputCls}
              value={f.return_at}
              onChange={set("return_at")}
            />
          </Labeled>
          <Labeled label="Passengers">
            <input
              type="number"
              min={1}
              className={inputCls}
              value={f.passengers}
              onChange={set("passengers")}
            />
          </Labeled>
          <Labeled label="Department">
            <select
              className={inputCls}
              value={f.department_code}
              onChange={set("department_code")}
            >
              <option value="">—</option>
              {DEPARTMENT_OPTIONS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Labeled>
        </FormGrid>
        {localErr && <Notice tone="error" text={localErr} />}
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            Submit request
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function TripDecisionForm({
  ws,
  trip,
  mode,
  onClose,
  onSaved,
}: {
  ws: OpsWorkspace;
  trip: OpsTrip;
  mode: "approve" | "reject";
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [vehicleId, setVehicleId] = useState(trip.vehicle_id ?? "");
  const [driverId, setDriverId] = useState(trip.driver_id ?? "");
  const [note, setNote] = useState("");
  const { busy, flash, run } = useOpsAction(onSaved);
  const approve = mode === "approve";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(
      async () => {
        const patch = approve
          ? {
              status: "approved",
              vehicle_id: vehicleId,
              driver_id: driverId || null,
              decision_note: nullIfEmpty(note),
              approved_by_name: ws.me.name || null,
            }
          : {
              status: "rejected",
              decision_note: note.trim(),
              approved_by_name: ws.me.name || null,
            };
        const ok = await dbWrite(db.from("ops_trips").update(patch).eq("id", trip.id));
        if (!ok) throw new Error("The decision could not be saved.");
        onClose();
      },
      approve ? "Trip approved." : "Trip rejected.",
    );
  };

  return (
    <Modal
      title={approve ? "Approve trip" : "Reject trip"}
      description={`${trip.reference} · ${trip.purpose} → ${trip.destination}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        {approve ? (
          <FormGrid>
            <Labeled label="Vehicle" required>
              <select
                required
                className={inputCls}
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
              >
                <option value="">Select vehicle</option>
                {ws.vehicles
                  .filter((v) => v.status !== "out_of_service" && v.status !== "in_maintenance")
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.registration_number} · {v.make_model}
                    </option>
                  ))}
              </select>
            </Labeled>
            <Labeled label="Driver">
              <select
                className={inputCls}
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
              >
                <option value="">No driver</option>
                {ws.drivers
                  .filter((d) => d.status === "active")
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.full_name}
                    </option>
                  ))}
              </select>
            </Labeled>
            <Labeled label="Decision note" span>
              <textarea
                rows={2}
                className={inputCls}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Labeled>
          </FormGrid>
        ) : (
          <Labeled label="Reason for rejection" required>
            <textarea
              required
              rows={3}
              className={inputCls}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Labeled>
        )}
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className={approve ? btnPrimary : btnDanger}
            disabled={busy || (approve ? !vehicleId : !note.trim())}
          >
            {approve ? "Approve trip" : "Reject trip"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function TripCompleteForm({
  trip,
  onClose,
  onSaved,
}: {
  trip: OpsTrip;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [endKm, setEndKm] = useState("");
  const [returnAt, setReturnAt] = useState(localNow());
  const { busy, flash, run } = useOpsAction(onSaved);
  const min = trip.start_km ?? 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const km = numOrNull(endKm);
    if (km === null) return;
    void run(async () => {
      const ok = await dbWrite(
        db
          .from("ops_trips")
          .update({ status: "completed", end_km: km, return_at: toIso(returnAt) })
          .eq("id", trip.id),
      );
      if (!ok) throw new Error("The trip could not be completed.");
      onClose();
    }, "Trip completed. Mileage recorded.");
  };

  return (
    <Modal
      title="Complete trip"
      description={`${trip.reference} · opening reading ${trip.start_km != null ? `${Number(trip.start_km).toLocaleString()} km` : "not recorded"}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <FormGrid>
          <Labeled label="Closing odometer (km)" required>
            <input
              type="number"
              min={min}
              required
              className={inputCls}
              value={endKm}
              onChange={(e) => setEndKm(e.target.value)}
            />
          </Labeled>
          <Labeled label="Returned at">
            <input
              type="datetime-local"
              className={inputCls}
              value={returnAt}
              onChange={(e) => setReturnAt(e.target.value)}
            />
          </Labeled>
        </FormGrid>
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy || !endKm}>
            Complete trip
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function FuelForm({
  ws,
  onClose,
  onSaved,
}: {
  ws: OpsWorkspace;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [f, setF] = useState({
    vehicle_id: "",
    trip_id: "",
    fuel_date: todayIso(),
    litres: "",
    cost: "",
    odometer_km: "",
    station: "",
  });
  const { busy, flash, run } = useOpsAction(onSaved);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));
  const tripOptions = ws.trips.filter(
    (t) => t.vehicle_id === f.vehicle_id && ["in_progress", "completed"].includes(t.status),
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const ok = await dbWrite(
        db.from("ops_fuel_records").insert({
          vehicle_id: f.vehicle_id,
          trip_id: f.trip_id || null,
          fuel_date: f.fuel_date,
          litres: numOrNull(f.litres) ?? 0,
          cost: numOrNull(f.cost) ?? 0,
          odometer_km: numOrNull(f.odometer_km),
          station: nullIfEmpty(f.station),
          recorded_by_name: ws.me.name || null,
        }),
      );
      if (!ok) throw new Error("The fuel record could not be saved.");
      onClose();
    }, "Fuel recorded.");
  };

  return (
    <Modal title="Record fuel" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <FormGrid>
          <Labeled label="Vehicle" required span>
            <select
              required
              className={inputCls}
              value={f.vehicle_id}
              onChange={(e) => setF((p) => ({ ...p, vehicle_id: e.target.value, trip_id: "" }))}
            >
              <option value="">Select vehicle</option>
              {ws.vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registration_number} · {v.make_model}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Date" required>
            <input
              type="date"
              required
              className={inputCls}
              value={f.fuel_date}
              onChange={set("fuel_date")}
            />
          </Labeled>
          <Labeled label="Linked trip">
            <select
              className={inputCls}
              value={f.trip_id}
              onChange={set("trip_id")}
              disabled={!f.vehicle_id}
            >
              <option value="">None</option>
              {tripOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.reference} · {t.purpose}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Litres" required>
            <input
              type="number"
              min={0.01}
              step="0.01"
              required
              className={inputCls}
              value={f.litres}
              onChange={set("litres")}
            />
          </Labeled>
          <Labeled label="Cost" required>
            <input
              type="number"
              min={0}
              step="0.01"
              required
              className={inputCls}
              value={f.cost}
              onChange={set("cost")}
            />
          </Labeled>
          <Labeled label="Odometer (km)">
            <input
              type="number"
              min={0}
              className={inputCls}
              value={f.odometer_km}
              onChange={set("odometer_km")}
            />
          </Labeled>
          <Labeled label="Station">
            <input className={inputCls} value={f.station} onChange={set("station")} />
          </Labeled>
        </FormGrid>
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy || !f.vehicle_id}>
            Save fuel record
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function MaintenanceForm({
  ws,
  onClose,
  onSaved,
}: {
  ws: OpsWorkspace;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [f, setF] = useState({
    vehicle_id: "",
    maintenance_type: "routine_service",
    status: "scheduled",
    service_date: todayIso(),
    description: "",
    provider: "",
    cost: "",
    odometer_km: "",
    next_service_date: "",
    next_service_km: "",
  });
  const { busy, flash, run } = useOpsAction(onSaved);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const ok = await dbWrite(
        db.from("ops_vehicle_maintenance").insert({
          vehicle_id: f.vehicle_id,
          maintenance_type: f.maintenance_type,
          status: f.status,
          service_date: f.service_date,
          description: nullIfEmpty(f.description),
          provider: nullIfEmpty(f.provider),
          cost: numOrNull(f.cost) ?? 0,
          odometer_km: numOrNull(f.odometer_km),
          next_service_date: f.next_service_date || null,
          next_service_km: numOrNull(f.next_service_km),
        }),
      );
      if (!ok) throw new Error("The maintenance record could not be saved.");
      onClose();
    }, "Maintenance logged.");
  };

  return (
    <Modal
      title="Log maintenance"
      description="Open jobs take the vehicle out of allocation until completed."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <FormGrid>
          <Labeled label="Vehicle" required span>
            <select required className={inputCls} value={f.vehicle_id} onChange={set("vehicle_id")}>
              <option value="">Select vehicle</option>
              {ws.vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registration_number} · {v.make_model}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Type">
            <select
              className={inputCls}
              value={f.maintenance_type}
              onChange={set("maintenance_type")}
            >
              {MAINTENANCE_TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Status">
            <select className={inputCls} value={f.status} onChange={set("status")}>
              {MAINTENANCE_STATUSES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Service date" required>
            <input
              type="date"
              required
              className={inputCls}
              value={f.service_date}
              onChange={set("service_date")}
            />
          </Labeled>
          <Labeled label="Cost">
            <input
              type="number"
              min={0}
              step="0.01"
              className={inputCls}
              value={f.cost}
              onChange={set("cost")}
            />
          </Labeled>
          <Labeled label="Description" span>
            <textarea
              rows={2}
              className={inputCls}
              value={f.description}
              onChange={set("description")}
            />
          </Labeled>
          <Labeled label="Garage / provider">
            <input className={inputCls} value={f.provider} onChange={set("provider")} />
          </Labeled>
          <Labeled label="Odometer (km)">
            <input
              type="number"
              min={0}
              className={inputCls}
              value={f.odometer_km}
              onChange={set("odometer_km")}
            />
          </Labeled>
          <Labeled label="Next service date">
            <input
              type="date"
              className={inputCls}
              value={f.next_service_date}
              onChange={set("next_service_date")}
            />
          </Labeled>
          <Labeled label="Next service at (km)">
            <input
              type="number"
              min={0}
              className={inputCls}
              value={f.next_service_km}
              onChange={set("next_service_km")}
            />
          </Labeled>
        </FormGrid>
        {flash?.tone === "error" && <Notice tone="error" text={flash.text} />}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy || !f.vehicle_id}>
            Save record
          </button>
        </div>
      </form>
    </Modal>
  );
}
