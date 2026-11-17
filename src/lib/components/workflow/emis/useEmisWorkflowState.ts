import { useState } from "react";
import {
  INITIAL_W01_LEARNERS,
  INITIAL_W02_ACTIVITIES,
  INITIAL_W03_CONTENT,
  INITIAL_W04_ENTERPRISE,
  INITIAL_W05_FINANCE,
  INITIAL_W07_GIVEHOPE,
  type W01LearnerRecord,
  type W02FarmStewActivityRecord,
  type W03ContentRecord,
  type W04EnterpriseOrderRecord,
  type W05FinancialRecord,
  type W07GiveHopeRecord,
} from "../../../data/emis-workflows";
import type { EMISStaffRosterEntry } from "../../../data/emis-roster";

export interface EmisWorkflowState {
  learners: W01LearnerRecord[];
  activities: W02FarmStewActivityRecord[];
  content: W03ContentRecord[];
  orders: W04EnterpriseOrderRecord[];
  finRequests: W05FinancialRecord[];
  giveHope: W07GiveHopeRecord[];
  actionNotice: string | null;
  verifyLearner: (id: string, staff: EMISStaffRosterEntry) => void;
  verifyActivity: (id: string, staff: EMISStaffRosterEntry) => void;
  advanceOrderStatus: (id: string, staff: EMISStaffRosterEntry) => void;
  approveContent: (id: string, staff: EMISStaffRosterEntry) => void;
  recordGiveHopeResults: (id: string, reached: number, staff: EMISStaffRosterEntry) => void;
}

export function useEmisWorkflowState(): EmisWorkflowState {
  const [learners, setLearners] = useState<W01LearnerRecord[]>(INITIAL_W01_LEARNERS);
  const [activities, setActivities] = useState<W02FarmStewActivityRecord[]>(INITIAL_W02_ACTIVITIES);
  const [content, setContent] = useState<W03ContentRecord[]>(INITIAL_W03_CONTENT);
  const [orders, setOrders] = useState<W04EnterpriseOrderRecord[]>(INITIAL_W04_ENTERPRISE);
  const [finRequests] = useState<W05FinancialRecord[]>(INITIAL_W05_FINANCE);
  const [giveHope, setGiveHope] = useState<W07GiveHopeRecord[]>(INITIAL_W07_GIVEHOPE);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const flash = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const verifyLearner = (id: string, staff: EMISStaffRosterEntry) => {
    setLearners((prev) =>
      prev.map((l) =>
        l.id === id
          ? {
              ...l,
              mealVerified: true,
              status: "Verified Complete",
              updatedAt: new Date().toISOString(),
              history: [
                ...l.history,
                {
                  timestamp: new Date().toISOString(),
                  staffId: staff.staffId,
                  staffName: staff.name,
                  action: `Verified by ${staff.name} (${staff.position})`,
                },
              ],
            }
          : l,
      ),
    );
    flash(`Learner record ${id} verified and updated in shared dataset.`);
  };

  const verifyActivity = (id: string, staff: EMISStaffRosterEntry) => {
    setActivities((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              mealVerified: true,
              dataQueryStatus: "Clean",
              status: "Verified Complete",
              updatedAt: new Date().toISOString(),
              history: [
                ...a.history,
                {
                  timestamp: new Date().toISOString(),
                  staffId: staff.staffId,
                  staffName: staff.name,
                  action: `MEAL Verified & approved for national reporting by ${staff.name}`,
                },
              ],
            }
          : a,
      ),
    );
    flash(`FARM STEW activity ${id} signed off for MEAL reporting.`);
  };

  const advanceOrderStatus = (id: string, staff: EMISStaffRosterEntry) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const nextStatus =
          o.fulfilmentStatus === "Stock Verified"
            ? "Dispatched"
            : o.fulfilmentStatus === "Dispatched"
              ? "Delivered & Signed"
              : o.fulfilmentStatus;
        return {
          ...o,
          fulfilmentStatus: nextStatus,
          status: nextStatus === "Delivered & Signed" ? "Verified Complete" : "In Progress",
          updatedAt: new Date().toISOString(),
          history: [
            ...o.history,
            {
              timestamp: new Date().toISOString(),
              staffId: staff.staffId,
              staffName: staff.name,
              action: `Fulfilment status updated to ${nextStatus}`,
            },
          ],
        };
      }),
    );
    flash(`Order ${id} advanced to next fulfilment stage.`);
  };

  const approveContent = (id: string, staff: EMISStaffRosterEntry) => {
    setContent((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              publicationStatus: "Approved For Release",
              status: "Verified Complete",
              updatedAt: new Date().toISOString(),
              history: [
                ...c.history,
                {
                  timestamp: new Date().toISOString(),
                  staffId: staff.staffId,
                  staffName: staff.name,
                  action: `Content approved for release by ${staff.name}`,
                },
              ],
            }
          : c,
      ),
    );
    flash(`Content ${id} approved for release.`);
  };

  const recordGiveHopeResults = (id: string, reached: number, staff: EMISStaffRosterEntry) => {
    setGiveHope((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              beneficiariesReached: reached,
              mealVerified: true,
              status: "Verified Complete",
              updatedAt: new Date().toISOString(),
              history: [
                ...g.history,
                {
                  timestamp: new Date().toISOString(),
                  staffId: staff.staffId,
                  staffName: staff.name,
                  action: `Results recorded: ${reached} beneficiaries reached. Submitted to MEAL.`,
                },
              ],
            }
          : g,
      ),
    );
    flash(`Give-Hope activity ${id} results recorded for MEAL.`);
  };

  return {
    learners,
    activities,
    content,
    orders,
    finRequests,
    giveHope,
    actionNotice,
    verifyLearner,
    verifyActivity,
    advanceOrderStatus,
    approveContent,
    recordGiveHopeResults,
  };
}
