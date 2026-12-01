import { useState, useTransition, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { StaffTask, ProgressionStage } from "./task-jira-export";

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
          due_date: row.due_date,
          jira_key: row.jira_key,
          jira_issue_type: row.jira_issue_type || "Task",
          position: row.position ?? 0,
          tags: Array.isArray(row.tags) ? row.tags : [],
          estimated_hours: row.estimated_hours,
          completed_at: row.completed_at,
          created_at: row.created_at || new Date().toISOString(),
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
        due_date: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
        jira_key: "EDU-101",
        jira_issue_type: "Task",
        position: 0,
        tags: ["Attendance", "Compliance"],
        estimated_hours: 2,
        completed_at: null,
        created_at: new Date().toISOString(),
      },
      {
        task_id: "starter-2",
        title: "Update learner interaction log & MEAL checklist",
        description: "Submit latest verification records to supervisor for sign-off.",
        progression: "in_progress",
        priority: "medium",
        due_date: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
        jira_key: "EDU-104",
        jira_issue_type: "Story",
        position: 1,
        tags: ["MEAL", "Learner"],
        estimated_hours: 4,
        completed_at: null,
        created_at: new Date().toISOString(),
      },
      {
        task_id: "starter-3",
        title: "Prepare quarterly operational expenditure breakdown",
        description: "Pending supervisor and finance coordinator approval before closure.",
        progression: "pending_review",
        priority: "urgent",
        due_date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        jira_key: "FIN-88",
        jira_issue_type: "Task",
        position: 2,
        tags: ["Finance", "Audit"],
        estimated_hours: 6,
        completed_at: null,
        created_at: new Date().toISOString(),
      },
      {
        task_id: "starter-4",
        title: "Sign Edunite Safeguarding and Code of Conduct",
        description: "Annual verification acknowledged and stored in HR profile.",
        progression: "done",
        priority: "low",
        due_date: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
        jira_key: "HR-12",
        jira_issue_type: "Task",
        position: 3,
        tags: ["HR", "Completed"],
        estimated_hours: 1,
        completed_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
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
          due_date: t.due_date,
          jira_key: t.jira_key,
          jira_issue_type: t.jira_issue_type,
          position: t.position,
          tags: t.tags,
          estimated_hours: t.estimated_hours,
        });
      }
    }
  };

  useEffect(() => {
    void loadTasks();
  }, [currentUserId]);

  const saveTask = async (
    editingTask: StaffTask | null,
    data: {
      title: string;
      description: string;
      progression: ProgressionStage;
      priority: "low" | "medium" | "high" | "urgent";
      due_date: string | null;
      jira_key: string | null;
      jira_issue_type: string;
      tags: string[];
      estimated_hours: number | null;
    },
  ) => {
    if (editingTask) {
      const updated = {
        ...data,
        completed_at: data.progression === "done" ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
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
          .update(updated)
          .eq("task_id", editingTask.task_id);
      }
    } else {
      const newTask: StaffTask = {
        task_id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: data.title,
        description: data.description,
        progression: data.progression,
        priority: data.priority,
        due_date: data.due_date,
        jira_key: data.jira_key,
        jira_issue_type: data.jira_issue_type,
        position: tasks.filter((t) => t.progression === data.progression).length,
        tags: data.tags,
        estimated_hours: data.estimated_hours,
        completed_at: data.progression === "done" ? new Date().toISOString() : null,
        created_at: new Date().toISOString(),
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
          due_date: newTask.due_date,
          jira_key: newTask.jira_key,
          jira_issue_type: newTask.jira_issue_type,
          position: newTask.position,
          tags: newTask.tags,
          estimated_hours: newTask.estimated_hours,
          completed_at: newTask.completed_at,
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
