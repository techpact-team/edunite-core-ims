import { useState, useTransition, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  StaffTask,
  ProgressionStage,
  isOverdue,
  isApproaching,
  APPROACHING_REMINDER_DAYS,
} from "./task-jira-export";

const LOCAL_STORAGE_KEY = "emis_staff_tasks_offline";

export function useStaffTasks() {
  const [, startTransition] = useTransition();
  const [tasks, setTasks] = useState<StaffTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentStaffId, setCurrentStaffId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data: authData } = await supabase.auth.getUser();
        const uid = authData.user?.id;
        if (!uid || !active) return;
        setCurrentUserId(uid);

        const { data: binding } = await supabase
          .from("emis_staff_auth_bindings")
          .select("staff_id")
          .eq("auth_user_id", uid)
          .eq("is_active", true)
          .maybeSingle();

        if (active && binding?.staff_id) {
          setCurrentStaffId(binding.staff_id as string);
        }
      } catch (err) {
        console.warn("Could not load auth binding", err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("emis_staff_tasks" as any)
        .select("*")
        .order("position", { ascending: true })
        .order("created_at", { ascending: false });

      if (error) {
        loadLocalFallback();
      } else if (data && data.length > 0) {
        const mapped: StaffTask[] = (data as any[]).map((row) => ({
          task_id: row.task_id,
          title: row.title,
          description: row.description || "",
          progression: (row.progression || "todo") as ProgressionStage,
          priority: (row.priority || "medium") as any,
          start_date: row.start_date ?? null,
          due_date: row.due_date ?? null,
          jira_key: row.jira_key,
          jira_issue_type: row.jira_issue_type || "Task",
          position: row.position ?? 0,
          tags: Array.isArray(row.tags) ? row.tags : [],
          estimated_hours: row.estimated_hours,
          completed_at: row.completed_at,
          created_at: row.created_at || new Date().toISOString(),
          reminder_state: row.reminder_state ?? null,
          attachments: Array.isArray(row.attachments) ? row.attachments : [],
        }));
        setTasks(mapped);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(mapped));
      } else {
        seedInitialTasksIfEmpty();
      }
    } catch {
      loadLocalFallback();
    } finally {
      setLoading(false);
    }
  };

  const loadLocalFallback = () => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        setTasks(JSON.parse(raw));
        return;
      }
    } catch {}
    seedInitialTasksIfEmpty();
  };

  const seedInitialTasksIfEmpty = async () => {
    const defaultTasks: StaffTask[] = [
      {
        task_id: "starter-1",
        title: "Complete weekly attendance and work plan review",
        description: "Verify check-in history and cross-reference with department sprint goals.",
        progression: "todo",
        priority: "high",
        start_date: new Date().toISOString().slice(0, 10),
        due_date: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
        jira_key: "EDU-101",
        jira_issue_type: "Task",
        position: 0,
        tags: ["Attendance", "Compliance"],
        estimated_hours: 2,
        completed_at: null,
        created_at: new Date().toISOString(),
        reminder_state: {},
      },
      {
        task_id: "starter-2",
        title: "Update learner interaction log & MEAL checklist",
        description: "Submit latest verification records to supervisor for sign-off.",
        progression: "in_progress",
        priority: "medium",
        start_date: new Date().toISOString().slice(0, 10),
        due_date: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
        jira_key: "EDU-104",
        jira_issue_type: "Story",
        position: 1,
        tags: ["MEAL", "Learner"],
        estimated_hours: 4,
        completed_at: null,
        created_at: new Date().toISOString(),
        reminder_state: {},
      },
      {
        task_id: "starter-3",
        title: "Prepare quarterly operational expenditure breakdown",
        description: "Pending supervisor and finance coordinator approval before closure.",
        progression: "pending_review",
        priority: "urgent",
        start_date: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
        due_date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        jira_key: "FIN-88",
        jira_issue_type: "Task",
        position: 2,
        tags: ["Finance", "Audit"],
        estimated_hours: 6,
        completed_at: null,
        created_at: new Date().toISOString(),
        reminder_state: {},
      },
      {
        task_id: "starter-4",
        title: "Sign Edunite Safeguarding and Code of Conduct",
        description: "Annual verification acknowledged and stored in HR profile.",
        progression: "done",
        priority: "low",
        start_date: new Date(Date.now() - 86400000 * 3).toISOString().slice(0, 10),
        due_date: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
        jira_key: "HR-12",
        jira_issue_type: "Task",
        position: 3,
        tags: ["HR", "Completed"],
        estimated_hours: 1,
        completed_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        reminder_state: {},
      },
    ];

    setTasks(defaultTasks);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(defaultTasks));

    if (currentUserId) {
      for (const t of defaultTasks) {
        void supabase.from("emis_staff_tasks" as any).insert({
          user_id: currentUserId,
          staff_id: currentStaffId,
          title: t.title,
          description: t.description,
          progression: t.progression,
          priority: t.priority,
          start_date: t.start_date,
          due_date: t.due_date,
          jira_key: t.jira_key,
          jira_issue_type: t.jira_issue_type,
          position: t.position,
          tags: t.tags,
          estimated_hours: t.estimated_hours,
          reminder_state: t.reminder_state ?? {},
        });
      }
    }
  };

  useEffect(() => {
    void loadTasks();
  }, [currentUserId]);

  // ── Due-date reminder notifications ─────────────────────────────────────────
  // On load (and whenever tasks change), surface a single in-app reminder for
  // approaching and overdue tasks that have not been notified yet. The
  // notification insert is scoped by RLS to the current staff binding and
  // deduped via reminder_state so the bell never spams.
  useEffect(() => {
    if (!currentStaffId) return;
    const dueTasks = tasks.filter(
      (t) => t.progression !== "done" && (isOverdue(t.due_date) || isApproaching(t.due_date)),
    );
    if (dueTasks.length === 0) return;

    (async () => {
      let changed = false;
      const next = tasks.map((t) => {
        const overdue = isOverdue(t.due_date);
        const approaching = isApproaching(t.due_date);
        if (t.progression === "done" || (!overdue && !approaching)) return t;
        const state = t.reminder_state ?? {};
        const shouldFireOverdue = overdue && !state.overdue_sent;
        const shouldFireApproaching = approaching && !state.approaching_sent;
        if (!shouldFireOverdue && !shouldFireApproaching) return t;

        const daysWord = overdue
          ? "is overdue"
          : `is due in ${Math.max(0, APPROACHING_REMINDER_DAYS)} day(s)`;
        const msg = `Task "${t.title}" ${daysWord}${t.due_date ? ` (${t.due_date})` : ""}.`;
        void supabase.from("emis_notifications" as any).insert({
          recipient_staff_id: currentStaffId,
          notification_type: overdue ? "task_overdue" : "task_due_soon",
          message: msg.slice(0, 500),
        });
        changed = true;
        return {
          ...t,
          reminder_state: {
            approaching_sent: shouldFireApproaching
              ? new Date().toISOString()
              : (state.approaching_sent ?? null),
            overdue_sent: shouldFireOverdue
              ? new Date().toISOString()
              : (state.overdue_sent ?? null),
          },
        };
      });
      if (changed) {
        setTasks(next);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
        for (const t of next) {
          if (
            !t.task_id.startsWith("starter-") &&
            !t.task_id.startsWith("local-") &&
            t.reminder_state
          ) {
            void supabase
              .from("emis_staff_tasks" as any)
              .update({ reminder_state: t.reminder_state })
              .eq("task_id", t.task_id);
          }
        }
      }
    })();
  }, [tasks, currentStaffId]);

  const saveTask = async (
    editingTask: StaffTask | null,
    data: {
      title: string;
      description: string;
      progression: ProgressionStage;
      priority: "low" | "medium" | "high" | "urgent";
      start_date: string | null;
      due_date: string | null;
      jira_key: string | null;
      jira_issue_type: string;
      tags: string[];
      estimated_hours: number | null;
      attachments?: StaffTask["attachments"];
    },
  ) => {
    if (editingTask) {
      const updated = {
        ...data,
        completed_at: data.progression === "done" ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
        attachments: data.attachments ?? editingTask.attachments ?? [],
      };
      const next = tasks.map((t) => (t.task_id === editingTask.task_id ? { ...t, ...updated } : t));
      setTasks(next);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));

      if (
        !editingTask.task_id.startsWith("starter-") &&
        !editingTask.task_id.startsWith("local-")
      ) {
        await supabase
          .from("emis_staff_tasks" as any)
          .update({
            title: updated.title,
            description: updated.description,
            progression: updated.progression,
            priority: updated.priority,
            start_date: updated.start_date,
            due_date: updated.due_date,
            jira_key: updated.jira_key,
            jira_issue_type: updated.jira_issue_type,
            tags: updated.tags,
            estimated_hours: updated.estimated_hours,
            completed_at: updated.completed_at,
            updated_at: updated.updated_at,
            attachments: updated.attachments ?? [],
          })
          .eq("task_id", editingTask.task_id);
      }
    } else {
      const newTask: StaffTask = {
        task_id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: data.title,
        description: data.description,
        progression: data.progression,
        priority: data.priority,
        start_date: data.start_date,
        due_date: data.due_date,
        jira_key: data.jira_key,
        jira_issue_type: data.jira_issue_type,
        position: tasks.filter((t) => t.progression === data.progression).length,
        tags: data.tags,
        estimated_hours: data.estimated_hours,
        completed_at: data.progression === "done" ? new Date().toISOString() : null,
        created_at: new Date().toISOString(),
        reminder_state: {},
        attachments: data.attachments ?? [],
      };
      const next = [newTask, ...tasks];
      setTasks(next);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));

      const { data: dbData } = await (supabase as any)
        .from("emis_staff_tasks")
        .insert({
          user_id: currentUserId,
          staff_id: currentStaffId,
          title: newTask.title,
          description: newTask.description,
          progression: newTask.progression,
          priority: newTask.priority,
          start_date: newTask.start_date,
          due_date: newTask.due_date,
          jira_key: newTask.jira_key,
          jira_issue_type: newTask.jira_issue_type,
          position: newTask.position,
          tags: newTask.tags,
          estimated_hours: newTask.estimated_hours,
          completed_at: newTask.completed_at,
          reminder_state: newTask.reminder_state ?? {},
          attachments: newTask.attachments ?? [],
        })
        .select("task_id")
        .maybeSingle();

      const createdId = (dbData as any)?.task_id;
      if (createdId) {
        setTasks((prev) =>
          prev.map((t) => (t.task_id === newTask.task_id ? { ...t, task_id: createdId } : t)),
        );
      }
    }
  };

  const deleteTask = async (taskId: string) => {
    const next = tasks.filter((t) => t.task_id !== taskId);
    setTasks(next);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));

    if (!taskId.startsWith("starter-") && !taskId.startsWith("local-")) {
      await supabase
        .from("emis_staff_tasks" as any)
        .delete()
        .eq("task_id", taskId);
    }
  };

  const moveTask = async (taskId: string, targetCol: ProgressionStage) => {
    const task = tasks.find((t) => t.task_id === taskId);
    if (!task || task.progression === targetCol) return;

    startTransition(() => {
      const next = tasks.map((t) =>
        t.task_id === taskId
          ? {
              ...t,
              progression: targetCol,
              completed_at: targetCol === "done" ? new Date().toISOString() : null,
            }
          : t,
      );
      setTasks(next);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
    });

    if (!taskId.startsWith("starter-") && !taskId.startsWith("local-")) {
      await supabase
        .from("emis_staff_tasks" as any)
        .update({
          progression: targetCol,
          completed_at: targetCol === "done" ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq("task_id", taskId);
    }
  };

  return {
    tasks,
    loading,
    loadTasks,
    saveTask,
    deleteTask,
    moveTask,
  };
}
