/**
 * StaffMyTasksTab — real tasks assigned to the authenticated staff member.
 * No seeded approval queues or unrelated workflow content.
 */
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useIMS } from "../../ims-context";
import { PageHeader } from "../ui-primitives";
import { ListTodo } from "lucide-react";

interface TaskRow {
  id: string;
  title: string;
  status: string;
  due: string | null;
}

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  in_progress: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  submitted: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  returned: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
};

function label(s: string) {
  return (s || "pending").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StaffMyTasksTab() {
  const { currentUser } = useIMS();
  // Resolve real text staff_id from auth binding, not the auth UUID
  const [staffId, setStaffId] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    (async () => {
      const { data: authData } = await supabase.auth.getUser();
      const authUid = authData.user?.id;
      if (!authUid || !active) return;
      const { data: binding } = await supabase
        .from("emis_staff_auth_bindings")
        .select("staff_id")
        .eq("auth_user_id", authUid)
        .eq("is_active", true)
        .maybeSingle();
      if (active && binding?.staff_id) setStaffId(binding.staff_id as string);
    })();
    return () => {
      active = false;
    };
  }, []);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!staffId) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const res = await supabase
          .from("emis_work_items")
          .select("work_id, title, status, due_at, description")
          .eq("assigned_to_staff_id", staffId)
          .order("created_at", { ascending: false })
          .limit(50);
        if (!active) return;
        if (res.error) {
          setError(true);
        } else {
          setTasks(
            (res.data || []).map((raw) => {
              const r = raw as {
                work_id: string;
                title: string;
                status: string;
                due_at: string | null;
                description: string;
              };
              return {
                id: r.work_id,
                title: r.title || r.description || "Untitled task",
                status: r.status || "pending",
                due: r.due_at,
              };
            }),
          );
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [staffId]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Tasks"
        description="Tasks assigned to you by your Lead."
        icon={ListTodo}
      />
      <div className="rounded-xl border border-border bg-card p-4">
        {loading ? (
          <p className="text-sm text-muted-foreground text-center py-6">Loading your tasks…</p>
        ) : error ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            We couldn't load your tasks right now. Please try again later.
          </p>
        ) : tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No tasks assigned yet.</p>
        ) : (
          <div className="space-y-2">
            {tasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{t.title}</p>
                  {t.due && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Due{" "}
                      {new Date(t.due).toLocaleDateString("en-GB", { timeZone: "Africa/Blantyre" })}
                    </p>
                  )}
                </div>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                    STATUS_STYLES[t.status] ?? "bg-muted text-muted-foreground"
                  }`}
                >
                  {label(t.status)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
