// EMIS Assistant knowledge base.
// Each entry pairs a set of trigger keywords with a helpful answer about the
// Edunite2Serve Integrated Management System. The assistant scores a user's
// question against every entry's keywords and returns the best match.

export interface EmisKbEntry {
  keywords: string[];
  answer: string;
}

export const emisKnowledgeBase: EmisKbEntry[] = [
  {
    keywords: [
      "requisition",
      "finance request",
      "submit requisition",
      "financial request",
      "request money",
      "request fund",
      "fund request",
    ],
    answer:
      "To submit a financial requisition:\n1. Open the VLC Lead Dashboard → Finance Requests.\n2. Fill in the Requisition Title, Purpose/Justification, Requested Amount and Currency.\n3. Optionally attach a supporting document (PDF/image).\n4. Click Submit Requisition.\n\nThe request is routed to the CFO/Finance Lead and appears under “My Finance Requests” with a unique reference and status. The CFO then reviews, returns it for correction, or forwards it to the Executive Director for a decision.",
  },
  {
    keywords: [
      "cfo",
      "finance lead",
      "review requisition",
      "forward to ed",
      "forward to executive",
      "finance dashboard",
    ],
    answer:
      "The CFO / Finance Lead reviews requisitions from the Finance Lead Dashboard → Requisitions:\n• Open a requisition to see full details and attachments.\n• Record review comments.\n• Return for correction (sends it back to the VLC Lead with feedback).\n• Mark reviewed and Forward to Executive Director once the review is complete.\n\nThe same requisition reference is preserved through every stage.",
  },
  {
    keywords: [
      "executive director",
      "ed decision",
      "approve requisition",
      "reject requisition",
      "return for clarification",
      "exec approval",
      "ed approve",
      "ed reject",
    ],
    answer:
      "The Executive Director decides forwarded requisitions from the Executive Dashboard:\n• Approve — the requisition becomes eligible for an invoice request (approval is not payment).\n• Reject — stays in history; no invoice can be requested.\n• Return for Clarification — goes back to the CFO, who may request more info from the VLC Lead.\n\nThe decision, comments and timestamp are saved and made visible to both the CFO and the VLC Lead.",
  },
  {
    keywords: ["invoice request", "request invoice", "ed request invoice", "invoice from cfo"],
    answer:
      "After an approved requisition, the Executive Director can click “Request Invoice” from the requisition. This creates an invoice request linked to the original requisition and routes it to the CFO, who submits the actual invoice (number, date, amount and document) back to the ED. One requisition reference connects every stage.",
  },
  {
    keywords: [
      "invoice submission",
      "submit invoice",
      "cfo invoice",
      "upload invoice",
      "invoice document",
    ],
    answer:
      "The CFO submits an invoice from the Finance Lead Dashboard → Invoices:\n1. Open the invoice request received from the ED.\n2. Enter the Invoice Number, Invoice Date, Amount and Currency.\n3. Upload the actual invoice document.\n4. Click Submit Invoice to ED.\n\nThe ED can then open the original requisition, download the invoice, acknowledge receipt or send clarification comments. Receiving an invoice does not mark the requisition as paid.",
  },
  {
    keywords: ["my task", "where are my tasks", "tasks", "assign task", "task report", "my tasks"],
    answer:
      "Your tasks live on your dashboard under the Tasks / My Tasks section. VLC Leads assign tasks to team members; staff see assigned tasks, upload evidence and submit reports. You can filter by status (To Do, In Progress, Done) and open a task to add comments or attach documents.",
  },
  {
    keywords: [
      "attendance",
      "check in",
      "check out",
      "qr attendance",
      "clock in",
      "time in",
      "time out",
    ],
    answer:
      "Attendance is captured through the QR attendance system:\n• Staff scan a QR code (or check in manually) to record Time In and Time Out.\n• Sessions can be GPS-stamped for verification.\n• VLC Leads and HR can review attendance records and export reports from their dashboards.\n\nOpen the Attendance tab on your dashboard to view your own record.",
  },
  {
    keywords: [
      "leave",
      "leave request",
      "annual leave",
      "sick leave",
      "leave approval",
      "apply for leave",
    ],
    answer:
      "To request leave:\n1. Open your dashboard → Leave / Leave Requests.\n2. Choose the leave type (annual, sick, etc.), start and end dates, and add a reason.\n3. Submit the request.\n\nIt routes to your reporting line (VLC Lead / HR) for approval. You can track the status (Pending, Approved, Rejected) on the same tab. HR manages leave balances and approvals from the HR Workspace.",
  },
  {
    keywords: [
      "password",
      "reset password",
      "forgot password",
      "change password",
      "login password",
    ],
    answer:
      "To reset your password:\n1. On the sign-in page, click “Forgot password?”.\n2. Enter your registered email and submit.\n3. Check your email for a secure recovery link.\n4. Open the link, set a new password (at least 8 characters), and save.\n\nYou'll be signed out so you can sign in with the new password. If the link has expired, request a new one from the same page.",
  },
  {
    keywords: [
      "dashboard",
      "which dashboard",
      "my dashboard",
      "role dashboard",
      "switch dashboard",
    ],
    answer:
      "Your dashboard is assigned based on your role (VLC Lead, Finance Lead/CFO, Executive Director, HR Lead, MEAL Lead, SuperAdmin or Staff). After sign-in you're routed automatically. SuperAdmins can reassign dashboards from User Management. You can switch theme (light/dark) using the toggle in the top-right corner.",
  },
  {
    keywords: ["role", "roles", "permission", "access", "who can", "authority", "authorize"],
    answer:
      "EMIS uses role-based access. Common roles: VLC Lead, Finance Lead (CFO), Executive Director, HR Lead, MEAL Lead, SuperAdmin and Staff. Permissions are enforced server-side — for example, only an authorized financial approver can approve/reject requisitions, and a request creator cannot approve their own request. SuperAdmins manage roles and assignments from the SuperAdmin Dashboard → Roles.",
  },
  {
    keywords: ["notification", "notify", "email notification", "in-app notification", "alert"],
    answer:
      "EMIS sends in-app notifications and email alerts for key events: requisition submitted, returned, forwarded, approved/rejected, invoice requested, invoice submitted, and invoice feedback. Each notification links back to the original requisition or invoice. Email failures do not erase saved business transactions.",
  },
  {
    keywords: ["report", "reporting", "submit report", "monthly report", "departmental report"],
    answer:
      "Reports are submitted through the Reporting hub on your dashboard. Choose the relevant form, fill in the period and details, attach supporting documents, and submit. Leads review submitted reports from their dashboards. Note: marking an ordinary departmental report “Reviewed” does not constitute financial approval — financial requisitions follow their own approval route.",
  },
  {
    keywords: ["hr", "human resources", "grievance", "contract", "payroll", "hr workspace"],
    answer:
      "The HR Workspace (HR Lead Dashboard) covers staff verification, contracts, leave management, grievances, attendance, payroll and HR forms. Staff access HR forms and leave from their own dashboard. Grievances marked confidential are restricted to authorized HR users.",
  },
  {
    keywords: ["meal", "monitoring evaluation", "data collection", "meal lead"],
    answer:
      "The MEAL Lead Dashboard supports data collection, executive reports and messaging. MEAL Leads collect field data, generate monitoring & evaluation reports, and coordinate with the Executive Director. Open the MEAL module from your dashboard launcher.",
  },
  {
    keywords: [
      "superadmin",
      "admin",
      "manage users",
      "invite user",
      "assign role",
      "system config",
    ],
    answer:
      "SuperAdmins manage the whole organization from the SuperAdmin Dashboard: user management, roles & permissions, departments, invitations, QR management, org settings and system maintenance. To invite a user, open Invitations, enter the email and role, and send the invite link.",
  },
  {
    keywords: ["document", "attachment", "upload file", "download attachment", "pdf"],
    answer:
      "Supporting documents (requisitions, invoices, reports, tasks) are uploaded and stored securely. Authorized reviewers can open and download attachments from the relevant record. If a download fails, it usually means the viewer isn't authorized for that record — check with your administrator or the record owner.",
  },
  {
    keywords: ["status", "requisition status", "workflow status", "track request"],
    answer:
      "A requisition moves through these stages: Submitted → Under CFO Review → (Returned for Correction) → CFO Reviewed → Forwarded to ED → Approved / Rejected / Returned by ED → Invoice Requested → Invoice Submitted → Invoice Received. Track the current status under “My Finance Requests” (VLC) or “Requisitions” (CFO). The reference never changes across stages.",
  },
  {
    keywords: ["vlc", "vlc lead", "vlc dashboard", "volunteer", "community lead"],
    answer:
      "The VLC Lead Dashboard is the home for VLC (Volunteer/Community) Leads. It includes Finance Requests, Team Tasks, Task Reports, Leave Requests, Attendance, and Policies. VLC Leads submit financial requisitions that route to the CFO, assign tasks to their team, and submit reports up the chain.",
  },
  {
    keywords: ["sign in", "login", "log in", "sign out", "log out", "authentication"],
    answer:
      "Sign in at the Edunite2Serve sign-in page with your registered email and password. After authentication you're routed to your role's dashboard. To sign out, use the sign-out option in your dashboard navigation. The EMIS Assistant only appears inside the portal after you've signed in.",
  },
];
