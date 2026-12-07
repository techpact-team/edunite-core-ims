/**
 * useRealtimeNotifications — fetches the current user's unread notifications
 * from the `emis_notifications` table and keeps them live via Supabase Realtime.
 *
 * The navbar bell uses this to show a live unread count and recent list
 * without a manual refresh. RLS on emis_notifications restricts rows to the
 * authenticated user, so no client-side filtering is needed.
 */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeTable } from "./use-realtime";

export interface LiveNotification {
  notification_id: string;
  notification_type: string;
  message: string;
  created_at: string;
  read_at: string | null;
  work_id: string | null;
  record_id: string | null;
  record_type: string | null;
  actor_staff_id: string | null;
}

export function useRealtimeNotifications() {
  const [notifications, setNotifications] = useState<LiveNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("emis_notifications")
        .select(
          "notification_id, notification_type, message, created_at, read_at, work_id, record_id, record_type, actor_staff_id",
        )
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) return;
      setNotifications((data ?? []) as unknown as LiveNotification[]);
    } catch {
      // silent — RLS or connectivity; the bell simply shows nothing
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useRealtimeTable("emis_notifications", {
    onChange: refresh,
    onReconnect: refresh,
    initialSync: false,
  });

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const markAllRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read_at);
    if (!unread.length) return;
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })),
    );
    const ids = unread.map((n) => n.notification_id);
    const { error } = await supabase
      .from("emis_notifications")
      .update({ read_at: new Date().toISOString() })
      .in("notification_id", ids);
    if (error) {
      // Revert on failure
      refresh();
    }
  }, [notifications, refresh]);

  const markRead = useCallback(
    async (notificationId: string) => {
      const nowIso = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) =>
          n.notification_id === notificationId ? { ...n, read_at: n.read_at ?? nowIso } : n,
        ),
      );
      const { error } = await supabase
        .from("emis_notifications")
        .update({ read_at: nowIso })
        .eq("notification_id", notificationId);
      if (error) {
        refresh();
      }
    },
    [refresh],
  );

  return { notifications, unreadCount, loading, markRead, markAllRead, refresh };
}
