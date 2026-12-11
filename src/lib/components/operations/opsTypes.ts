/**
 * Operations Management — record types and option lists.
 * Shapes mirror the ops_* tables. Stage gates, stock levels, trip conflicts,
 * odometer sync and policy versioning are enforced by database triggers.
 */

export interface Option<T extends string = string> {
  value: T;
  label: string;
}

export interface OpsDoc {
  name: string;
  storagePath: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
}

export interface OpsStaffLite {
  staff_id: string;
  full_name: string;
  position: string;
  department_code: string | null;
}

export interface OpsFinanceLink {
  reference: string;
  title: string | null;
  amount: number | null;
  currency: string | null;
  status: string | null;
}

// ---------- Option lists
export const ASSET_CATEGORIES = [
  "IT Equipment",
  "Furniture & Fittings",
  "Office Equipment",
  "Communication",
  "Machinery & Tools",
  "Vehicle",
  "Other",
];

export const CONDITIONS: Option[] = [
  { value: "new", label: "New" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "poor", label: "Poor" },
  { value: "defective", label: "Defective" },
];

export const ASSET_STATUSES: Option[] = [
  { value: "active", label: "Active" },
  { value: "in_maintenance", label: "In maintenance" },
  { value: "lost", label: "Lost" },
  { value: "disposed", label: "Disposed" },
];

export const ASSET_EVENT_TYPES: Option[] = [
  { value: "allocation", label: "Allocate to employee" },
  { value: "transfer", label: "Transfer" },
  { value: "maintenance", label: "Maintenance" },
  { value: "condition_check", label: "Condition check" },
  { value: "disposal", label: "Dispose" },
];

export const INVENTORY_CATEGORIES: Option[] = [
  { value: "office_supplies", label: "Office supplies" },
  { value: "equipment", label: "Equipment" },
  { value: "consumables", label: "Consumables" },
];

export const MOVEMENT_TYPES: Option[] = [
  { value: "received", label: "Stock received" },
  { value: "issued", label: "Stock issued" },
  { value: "adjustment", label: "Stock adjustment" },
];

export const PROCUREMENT_STAGES: Option[] = [
  { value: "departmental_request", label: "Departmental request" },
  { value: "operations_review", label: "Operations review" },
  { value: "budget_confirmation", label: "Budget confirmation" },
  { value: "approval", label: "Approval" },
  { value: "supplier_selection", label: "Supplier selection" },
  { value: "purchase_order", label: "Purchase order" },
  { value: "goods_received", label: "Goods received" },
  { value: "invoice_submitted", label: "Invoice submission" },
  { value: "payment_processing", label: "Payment processing" },
  { value: "paid", label: "Paid" },
  { value: "rejected", label: "Rejected" },
];

/** Ordered happy-path stages; each one moves to the next only. */
export const PROCUREMENT_FLOW = PROCUREMENT_STAGES.slice(0, 10).map((s) => s.value);

export const SUPPLIER_STATUSES: Option[] = [
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "inactive", label: "Inactive" },
  { value: "blacklisted", label: "Blacklisted" },
];

export const VEHICLE_TYPES: Option[] = [
  { value: "sedan", label: "Sedan" },
  { value: "4x4", label: "4x4 / SUV" },
  { value: "pickup", label: "Pickup" },
  { value: "van", label: "Van" },
  { value: "minibus", label: "Minibus" },
  { value: "motorcycle", label: "Motorcycle" },
  { value: "truck", label: "Truck" },
  { value: "other", label: "Other" },
];

export const FUEL_TYPES: Option[] = [
  { value: "petrol", label: "Petrol" },
  { value: "diesel", label: "Diesel" },
  { value: "hybrid", label: "Hybrid" },
  { value: "electric", label: "Electric" },
];

export const VEHICLE_STATUSES: Option[] = [
  { value: "available", label: "Available" },
  { value: "allocated", label: "Allocated" },
  { value: "in_maintenance", label: "In maintenance" },
  { value: "out_of_service", label: "Out of service" },
];

export const TRIP_STATUSES: Option[] = [
  { value: "requested", label: "Requested" },
  { value: "approved", label: "Approved" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

export const DRIVER_STATUSES: Option[] = [
  { value: "active", label: "Active" },
  { value: "on_leave", label: "On leave" },
  { value: "suspended", label: "Suspended" },
];

export const MAINTENANCE_TYPES: Option[] = [
  { value: "routine_service", label: "Routine service" },
  { value: "repair", label: "Repair" },
  { value: "inspection", label: "Inspection" },
  { value: "tyres", label: "Tyres" },
  { value: "other", label: "Other" },
];

export const MAINTENANCE_STATUSES: Option[] = [
  { value: "scheduled", label: "Scheduled" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];

export const MEETING_TYPES: Option[] = [
  { value: "management", label: "Management" },
  { value: "departmental", label: "Departmental" },
  { value: "operations", label: "Operations" },
  { value: "committee", label: "Committee" },
  { value: "board", label: "Board" },
  { value: "other", label: "Other" },
];

export const MEETING_STATUSES: Option[] = [
  { value: "scheduled", label: "Scheduled" },
  { value: "held", label: "Held" },
  { value: "minuted", label: "Minuted" },
  { value: "cancelled", label: "Cancelled" },
];

export const ACTION_STATUSES: Option[] = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" },
  { value: "cancelled", label: "Cancelled" },
];

export const POLICY_CATEGORIES = [
  "Governance",
  "HR",
  "Finance",
  "Procurement",
  "Operations",
  "ICT",
  "Safeguarding",
  "Other",
];

export const POLICY_STATUSES: Option[] = [
  { value: "draft", label: "Draft" },
  { value: "pending_approval", label: "Pending approval" },
  { value: "approved", label: "Approved" },
  { value: "retired", label: "Retired" },
];

export const CONTRACT_TYPES: Option[] = [
  { value: "supply", label: "Supply" },
  { value: "service", label: "Service" },
  { value: "lease", label: "Lease" },
  { value: "consultancy", label: "Consultancy" },
  { value: "grant_agreement", label: "Grant agreement" },
  { value: "mou", label: "MoU" },
  { value: "employment", label: "Employment-related" },
  { value: "other", label: "Other" },
];

export const CONTRACT_STATUSES: Option[] = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "renewed", label: "Renewed" },
  { value: "expired", label: "Expired" },
  { value: "terminated", label: "Terminated" },
];

export const DEPARTMENT_OPTIONS = [
  "ADMIN",
  "FINANCE",
  "ENTERPRISE",
  "FARM_STEW",
  "MEAL",
  "VLC",
  "EDUNITE",
  "GIVE_HOPE",
];

// ---------- Records
export interface OpsAsset {
  id: string;
  asset_tag: string;
  name: string;
  category: string;
  description: string | null;
  purchase_date: string | null;
  purchase_cost: number;
  currency: string;
  condition: string;
  location: string | null;
  assigned_staff_id: string | null;
  assigned_name: string | null;
  department_code: string | null;
  warranty_provider: string | null;
  warranty_expiry: string | null;
  status: string;
  disposal_date: string | null;
  disposal_method: string | null;
  disposal_value: number | null;
  finance_reference: string | null;
  created_at: string;
}

export interface OpsAssetEvent {
  id: string;
  asset_id: string;
  event_type: string;
  event_date: string;
  from_holder: string | null;
  to_staff_id: string | null;
  to_holder_name: string | null;
  to_location: string | null;
  condition: string | null;
  cost: number;
  details: string | null;
  document: OpsDoc[];
  recorded_by_name: string | null;
  created_at: string;
}

export interface OpsItem {
  id: string;
  item_code: string;
  name: string;
  category: string;
  unit: string;
  location: string | null;
  quantity_on_hand: number;
  minimum_stock: number;
  unit_cost: number;
  reorder_alert: boolean;
  reorder_alerted_at: string | null;
  created_at: string;
}

export interface OpsMovement {
  id: string;
  item_id: string;
  movement_type: string;
  quantity: number;
  balance_after: number | null;
  movement_date: string;
  counterparty: string | null;
  reference: string | null;
  reason: string | null;
  recipient_staff_id: string | null;
  recorded_by_name: string | null;
  created_at: string;
}

export interface OpsSupplier {
  id: string;
  reference: string;
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  services: string;
  registration_number: string | null;
  registration_body: string | null;
  tax_number: string | null;
  status: string;
  performance_rating: number | null;
  performance_notes: string | null;
  documents: OpsDoc[];
  created_at: string;
}

export interface OpsHistoryEntry {
  from?: string;
  to?: string;
  at: string;
  by: string | null;
  note?: string | null;
}

export interface OpsProcurement {
  id: string;
  reference: string;
  title: string;
  description: string | null;
  department_code: string | null;
  requested_by_staff_id: string | null;
  requested_by_name: string | null;
  estimated_cost: number;
  currency: string;
  stage: string;
  operations_comment: string | null;
  budget_reference: string | null;
  budget_id?: string | null;
  budget_confirmed_amount: number | null;
  approval_reference: string | null;
  supplier_id: string | null;
  supplier_name: string | null;
  purchase_order_no: string | null;
  purchase_order_value: number | null;
  goods_received_at: string | null;
  goods_received_note: string | null;
  invoice_number: string | null;
  invoice_amount: number | null;
  invoice_date: string | null;
  payment_reference: string | null;
  payment_id?: string | null;
  payment_date: string | null;
  rejection_reason: string | null;
  documents: OpsDoc[];
  history: OpsHistoryEntry[];
  created_at: string;
}

export interface OpsDriver {
  id: string;
  reference: string;
  full_name: string;
  staff_id: string | null;
  phone: string | null;
  license_number: string;
  license_class: string | null;
  license_expiry: string | null;
  status: string;
  notes: string | null;
}

export interface OpsVehicle {
  id: string;
  reference: string;
  registration_number: string;
  make_model: string;
  vehicle_type: string;
  fuel_type: string;
  status: string;
  allocated_department: string | null;
  allocated_to_name: string | null;
  driver_id: string | null;
  odometer_km: number;
  insurance_expiry: string | null;
  next_service_date: string | null;
  next_service_km: number | null;
}

export interface OpsTrip {
  id: string;
  reference: string;
  vehicle_id: string | null;
  driver_id: string | null;
  requested_by_staff_id: string | null;
  requested_by_name: string | null;
  department_code: string | null;
  purpose: string;
  destination: string;
  departure_at: string;
  return_at: string | null;
  passengers: number;
  status: string;
  decision_note: string | null;
  approved_by_name: string | null;
  start_km: number | null;
  end_km: number | null;
  distance_km: number | null;
  created_at: string;
}

export interface OpsFuel {
  id: string;
  vehicle_id: string;
  trip_id: string | null;
  fuel_date: string;
  litres: number;
  cost: number;
  odometer_km: number | null;
  station: string | null;
  recorded_by_name: string | null;
}

export interface OpsMaintenance {
  id: string;
  reference: string;
  vehicle_id: string;
  service_date: string;
  maintenance_type: string;
  description: string | null;
  provider: string | null;
  cost: number;
  odometer_km: number | null;
  status: string;
  next_service_date: string | null;
  next_service_km: number | null;
}

export interface OpsParticipant {
  staff_id: string | null;
  name: string;
  invitation: "invited" | "accepted" | "declined";
  attended: boolean;
}

export interface OpsMeeting {
  id: string;
  reference: string;
  title: string;
  meeting_type: string;
  department_code: string | null;
  meeting_date: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  chair_name: string | null;
  secretary_name: string | null;
  agenda: string | null;
  participants: OpsParticipant[];
  invitations_sent_at: string | null;
  status: string;
  minutes: string | null;
  decisions: string | null;
  minuted_at: string | null;
  created_by_name: string | null;
}

export interface OpsAction {
  id: string;
  reference: string;
  meeting_id: string | null;
  description: string;
  owner_staff_id: string | null;
  owner_name: string;
  due_date: string;
  status: string;
  completion_note: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface OpsPolicy {
  id: string;
  reference: string;
  title: string;
  category: string;
  responsible_department: string;
  owner_name: string | null;
  version: string;
  summary: string | null;
  content: string | null;
  approval_status: string;
  approved_by_name: string | null;
  approved_at: string | null;
  effective_date: string | null;
  review_date: string | null;
  requires_acknowledgement: boolean;
  change_note: string | null;
  created_at: string;
}

export interface OpsPolicyVersion {
  id: string;
  policy_id: string;
  version: string;
  content: string | null;
  approval_status: string;
  change_note: string | null;
  recorded_by_name: string | null;
  created_at: string;
}

export interface OpsAck {
  id: string;
  policy_id: string;
  policy_version: string;
  user_id: string;
  staff_id: string | null;
  staff_name: string | null;
  acknowledged_at: string;
}

export interface OpsContract {
  id: string;
  reference: string;
  title: string;
  contract_type: string;
  counterparty_name: string;
  counterparty_contact: string | null;
  responsible_department: string;
  owner_staff_id: string | null;
  owner_name: string | null;
  start_date: string;
  end_date: string | null;
  value: number;
  currency: string;
  status: string;
  auto_renewal: boolean;
  renewal_notice_days: number;
  supplier_id: string | null;
  finance_reference: string | null;
  parties: { name: string; role: string }[];
  documents: OpsDoc[];
  notes: string | null;
  created_at: string;
}
