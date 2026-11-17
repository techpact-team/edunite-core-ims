import type { EMISStaffRosterEntry } from "../../../data/emis-roster";
import type {
  W01LearnerRecord,
  W02FarmStewActivityRecord,
  W03ContentRecord,
  W04EnterpriseOrderRecord,
  W05FinancialRecord,
  W07GiveHopeRecord,
} from "../../../data/emis-workflows";

export type AnyEmisRecord =
  | W01LearnerRecord
  | W02FarmStewActivityRecord
  | W03ContentRecord
  | W04EnterpriseOrderRecord
  | W05FinancialRecord
  | W07GiveHopeRecord;

export interface PanelSharedProps {
  activeStaff: EMISStaffRosterEntry;
  isSaving: boolean;
  onSave: (record: AnyEmisRecord) => Promise<void>;
  onNotice: (msg: string) => void;
}
