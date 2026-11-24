import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { StaffVerification } from "./StaffVerification";
import { field, errorMessage } from "./workspace";
import { PrimaryButton, SectionCard } from "../ui-primitives";
import type { SuperAdminStaffItem } from "../../superadmin.functions";
export function DepartmentAccess({
  staff,
  refresh,
}: {
  staff: SuperAdminStaffItem[];
  refresh: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  return (
    <SectionCard title="HR department permissions">
      <button className="font-semibold text-primary underline" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Manage staff permissions"}
      </button>
      {open && (
        <StaffVerification>
          <form
            className="mt-3 grid gap-3 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const v = new FormData(e.currentTarget);
              setBusy(true);
              setMessage("");
              try {
                const { error } = await (supabase.rpc as any)("emis_hr_assign", {
                  p_staff: String(v.get("staff")),
                  p_department: String(v.get("dept")),
                  p_permission: String(v.get("permission")),
                  p_enable: v.get("operation") === "grant",
                });
                if (error) throw error;
                await refresh();
                setMessage("Department access updated.");
              } catch (err) {
                setMessage(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Staff member
              <select className={field} name="staff" required>
                {staff.map((s) => (
                  <option key={s.staffId} value={s.staffId}>
                    {s.fullName}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Department scope
              <select className={field} name="dept" required>
                {Array.from(
                  new Map(
                    staff.flatMap((s) =>
                      s.departmentCode
                        ? [[s.departmentCode, s.departmentName ?? s.departmentCode] as const]
                        : [],
                    ),
                  ),
                ).map(([d, n]) => (
                  <option key={d} value={d}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Permission
              <select className={field} name="permission">
                <option value="hr.manage">HR officer</option>
                <option value="leave.approve">Leave approver</option>
                <option value="hr.forms.publish">Publish forms (HR officer)</option>
                <option value="hr.export">Export reports (HR officer)</option>
              </select>
            </label>
            <label>
              Change
              <select className={field} name="operation">
                <option value="grant">Grant access</option>
                <option value="revoke">Revoke access</option>
              </select>
            </label>
            <PrimaryButton disabled={busy || !staff.length}>Apply permission</PrimaryButton>
            <p role="status">{message}</p>
          </form>
        </StaffVerification>
      )}
    </SectionCard>
  );
}
