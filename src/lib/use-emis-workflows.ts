import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listEmisRecords,
  saveEmisRecord,
  voidEmisRecord,
  type EMISRecordType,
  type EMISWorkflowRecord,
} from "./emis-workflow.functions";

import type {
  W01LearnerRecord,
  W02FarmStewActivityRecord,
  W03ContentRecord,
  W04EnterpriseOrderRecord,
  W05FinancialRecord,
  W07GiveHopeRecord,
} from "./data/emis-workflows";

type AnyRecord =
  | W01LearnerRecord
  | W02FarmStewActivityRecord
  | W03ContentRecord
  | W04EnterpriseOrderRecord
  | W05FinancialRecord
  | W07GiveHopeRecord;

function fromDb(r: EMISWorkflowRecord): AnyRecord {
  return {
    ...(r.payload as Record<string, unknown>),
    id: r.id,
    reference: r.reference,
    status: r.status,
    createdByStaffId: r.created_by_staff_id ?? "",
    createdByName: r.created_by_name ?? "",
    currentAssigneeStaffId: r.current_assignee_staff_id ?? undefined,
    currentAssigneeName: r.current_assignee_name ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  } as AnyRecord;
}

const queryKeys: Record<EMISRecordType, string> = {
  W01: "emis-w01",
  W02: "emis-w02",
  W03: "emis-w03",
  W04: "emis-w04",
  W05: "emis-w05",
  W06: "emis-w06",
  W07: "emis-w07",
};

export function useEmisWorkflowRecords(type: EMISRecordType) {
  const listFn = useServerFn(listEmisRecords);
  return useQuery({
    queryKey: [queryKeys[type]],
    queryFn: async () => {
      const rows = (await listFn({ data: { recordType: type } })) as EMISWorkflowRecord[];
      return rows.map(fromDb);
    },
  });
}

export function useSaveEmisRecord() {
  const saveFn = useServerFn(saveEmisRecord);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      id?: string;
      recordType: EMISRecordType;
      reference: string;
      status: string;
      payload: Record<string, unknown>;
      createdByStaffId?: string;
      createdByName?: string;
      currentAssigneeStaffId?: string;
      currentAssigneeName?: string;
    }) => saveFn({ data: input }),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: [queryKeys[variables.recordType]] });
    },
  });
}

export function useVoidEmisRecord() {
  const voidFn = useServerFn(voidEmisRecord);
  return useMutation({
    mutationFn: async (input: { id: string; reason: string; type: EMISRecordType }) =>
      voidFn({ data: { id: input.id, reason: input.reason } }),
  });
}
