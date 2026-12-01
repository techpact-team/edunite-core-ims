export type ProgressionStage = "todo" | "in_progress" | "pending_review" | "done";

export interface StaffTask {
  task_id: string;
  title: string;
  description: string;
  progression: ProgressionStage;
  priority: "low" | "medium" | "high" | "urgent";
  due_date: string | null;
  jira_key: string | null;
  jira_issue_type: string;
  position: number;
  tags: string[];
  estimated_hours: number | null;
  completed_at: string | null;
  created_at: string;
}

export function exportTasksToJiraCSV(tasks: StaffTask[]): void {
  const headers = [
    "Issue key",
    "Issue id",
    "Summary",
    "Description",
    "Status",
    "Issue Type",
    "Priority",
    "Due Date",
    "Labels",
    "Original Estimate (hours)",
    "Created",
  ];

  const progressionToJiraStatus: Record<ProgressionStage, string> = {
    todo: "To Do",
    in_progress: "In Progress",
    pending_review: "In Review",
    done: "Done",
  };

  const rows = tasks.map((t) => {
    const escape = (val: string | null | undefined) => {
      if (!val) return '""';
      return `"${String(val).replace(/"/g, '""')}"`;
    };

    return [
      escape(t.jira_key || ""),
      escape(t.task_id),
      escape(t.title),
      escape(t.description),
      escape(progressionToJiraStatus[t.progression] || "To Do"),
      escape(t.jira_issue_type || "Task"),
      escape(t.priority.toUpperCase()),
      escape(t.due_date || ""),
      escape(t.tags.join(" ")),
      escape(t.estimated_hours ? String(t.estimated_hours) : ""),
      escape(t.created_at),
    ].join(",");
  });

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `edunite_tasks_jira_export_${new Date().toISOString().slice(0, 10)}.csv`,
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportTasksToJiraJSON(tasks: StaffTask[]): void {
  const progressionToJiraStatus: Record<ProgressionStage, string> = {
    todo: "To Do",
    in_progress: "In Progress",
    pending_review: "In Review",
    done: "Done",
  };

  const jiraData = {
    projects: [
      {
        name: "Edunite2Serve IMS Tasks",
        key: "EDU",
        issues: tasks.map((t) => ({
          key: t.jira_key || undefined,
          externalId: t.task_id,
          summary: t.title,
          description: t.description,
          status: progressionToJiraStatus[t.progression],
          issueType: t.jira_issue_type || "Task",
          priority: t.priority.charAt(0).toUpperCase() + t.priority.slice(1),
          dueDate: t.due_date,
          labels: t.tags,
          estimate: t.estimated_hours ? `${t.estimated_hours}h` : undefined,
          created: t.created_at,
        })),
      },
    ],
  };

  const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(jiraData, null, 2))}`;
  const link = document.createElement("a");
  link.setAttribute("href", jsonString);
  link.setAttribute(
    "download",
    `edunite_tasks_jira_export_${new Date().toISOString().slice(0, 10)}.json`,
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
