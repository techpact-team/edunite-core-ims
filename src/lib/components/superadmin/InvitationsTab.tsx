import React, { useState } from "react";
import {
  Mail,
  Send,
  RefreshCw,
  XCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
} from "lucide-react";
import type { SuperAdminInvitationItem } from "@/lib/superadmin.functions";

interface InvitationsTabProps {
  invitations: SuperAdminInvitationItem[];
  onRefresh: () => void;
  onRevoke: (invitationId: string) => Promise<any>;
  onResend: (invitationId: string) => Promise<any>;
}

export function InvitationsTab({
  invitations,
  onRefresh,
  onRevoke,
  onResend,
}: InvitationsTabProps) {
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleRevoke = async (id: string) => {
    setIsProcessing(id);
    setFeedback(null);
    try {
      const res = await onRevoke(id);
      if (res?.success) {
        setFeedback({ type: "success", text: "Invitation successfully revoked." });
        onRefresh();
      } else {
        setFeedback({ type: "error", text: res?.error || "Failed to revoke invitation." });
      }
    } catch (e: any) {
      setFeedback({ type: "error", text: e.message || "An unexpected error occurred." });
    } finally {
      setIsProcessing(null);
    }
  };

  const handleResend = async (id: string) => {
    setIsProcessing(id);
    setFeedback(null);
    try {
      const res = await onResend(id);
      if (res?.success) {
        setFeedback({ type: "success", text: "Invitation email queued for re-dispatch." });
        onRefresh();
      } else {
        setFeedback({ type: "error", text: res?.error || "Failed to resend invitation." });
      }
    } catch (e: any) {
      setFeedback({ type: "error", text: e.message || "An unexpected error occurred." });
    } finally {
      setIsProcessing(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Information Header */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-lg">Staff Invitation Management</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                Issue and track secure account activation invitations for roster staff members.
              </p>
            </div>
          </div>
          <button
            onClick={onRefresh}
            title="Reload invitations"
            className="p-2 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Sender details note per prompt */}
        <div className="p-3 rounded-lg bg-muted/40 border border-border/60 text-xs space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <AlertCircle className="w-3.5 h-3.5 text-blue-500" />
            <span>Configured Invitation Sender:</span>
          </div>
          <p className="text-muted-foreground">
            Invitations are dispatched from <code>invitations@notify.edunite2serve.org</code> via
            verified domain delivery when Resend is configured, or via primary Hostinger SMTP
            fallback. Passwords are never sent over email.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg text-sm border flex items-center justify-between ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200"
              : "bg-destructive/10 text-destructive border-destructive/20"
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="text-xs underline font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {/* Invitations Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <th className="py-3 px-4">Recipient Email</th>
                <th className="py-3 px-4">Staff ID</th>
                <th className="py-3 px-4">Role Assigned</th>
                <th className="py-3 px-4">Delivery Status</th>
                <th className="py-3 px-4">Activation Status</th>
                <th className="py-3 px-4">Expires At</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {invitations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground text-sm">
                    No active or historical staff invitations found. Invite staff from the User
                    Management tab.
                  </td>
                </tr>
              ) : (
                invitations.map((inv) => (
                  <tr key={inv.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-foreground">{inv.email}</td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {inv.staffId || "Unlinked"}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium">{inv.role}</td>
                    <td className="py-3 px-4">
                      {inv.deliveryStatus === "delivered" && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Delivered
                        </span>
                      )}
                      {inv.deliveryStatus === "pending" && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                          <Clock className="w-3.5 h-3.5" /> Pending
                        </span>
                      )}
                      {inv.deliveryStatus === "failed" && (
                        <span
                          className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                          title={inv.deliveryError || undefined}
                        >
                          <XCircle className="w-3.5 h-3.5" /> Failed
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {inv.activationStatus === "accepted" && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                          Accepted
                        </span>
                      )}
                      {inv.activationStatus === "pending" && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                          Pending
                        </span>
                      )}
                      {inv.activationStatus === "revoked" && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300">
                          Revoked
                        </span>
                      )}
                      {inv.activationStatus === "expired" && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                          Expired
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">
                      {new Date(inv.expiresAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {inv.activationStatus === "pending" && (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleResend(inv.id)}
                            disabled={isProcessing === inv.id}
                            className="px-2 py-1 text-xs rounded border border-border hover:bg-muted text-foreground inline-flex items-center gap-1"
                            title="Resend invitation email"
                          >
                            <Send className="w-3 h-3" /> Resend
                          </button>
                          <button
                            onClick={() => handleRevoke(inv.id)}
                            disabled={isProcessing === inv.id}
                            className="px-2 py-1 text-xs rounded border border-rose-300 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            title="Revoke invitation"
                          >
                            Revoke
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
