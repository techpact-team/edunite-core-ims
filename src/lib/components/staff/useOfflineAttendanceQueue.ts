/**
 * useOfflineAttendanceQueue — caches attendance submissions in localStorage
 * when offline and automatically flushes them to Cloud when the connection
 * restores. Idempotent and safe to run repeatedly.
 */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "emis_offline_attendance_queue";

interface QueuedAttendance {
  id: string;
  staffId: string;
  attendanceDate: string;
  payload: Record<string, unknown>;
  mode: "insert" | "update";
  existingId: string | undefined;
  createdAt: number;
  attempts: number;
}

function loadQueue(): QueuedAttendance[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedAttendance[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(queue: QueuedAttendance[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // storage may be full or unavailable; fail silently
  }
}

export interface OfflineAttendanceInput {
  staffId: string;
  attendanceDate: string;
  payload: Record<string, unknown>;
  mode: "insert" | "update";
  existingId: string | undefined;
}

export function useOfflineAttendanceQueue() {
  const [queue, setQueue] = useState<QueuedAttendance[]>([]);
  const [online, setOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [flushing, setFlushing] = useState(false);

  // Load on mount + listen for connection changes
  useEffect(() => {
    setQueue(loadQueue());
    const onUp = () => {
      setOnline(true);
    };
    const onDown = () => setOnline(false);
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    return () => {
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
    };
  }, []);

  const enqueue = useCallback((item: OfflineAttendanceInput) => {
    setQueue((prev) => {
      // Replace any existing queued entry for the same date + staff
      const filtered = prev.filter(
        (q) => q.attendanceDate !== item.attendanceDate || q.staffId !== item.staffId,
      );
      const next: QueuedAttendance = {
        id: `${item.staffId}-${item.attendanceDate}-${Date.now()}`,
        staffId: item.staffId,
        attendanceDate: item.attendanceDate,
        payload: item.payload,
        mode: item.mode,
        existingId: item.existingId,
        createdAt: Date.now(),
        attempts: 0,
      };
      const updated = [...filtered, next];
      saveQueue(updated);
      return updated;
    });
  }, []);

  const flush = useCallback(async () => {
    if (flushing) return;
    setFlushing(true);
    try {
      const current = loadQueue();
      if (current.length === 0) return;
      const remaining: QueuedAttendance[] = [];
      for (const item of current) {
        item.attempts += 1;
        try {
          let result;
          if (item.mode === "update" && item.existingId) {
            result = await supabase
              .from("emis_attendance_records")
              .update(item.payload)
              .eq("attendance_id", item.existingId);
          } else {
            result = await supabase.from("emis_attendance_records").insert(item.payload);
          }
          if (result.error) throw result.error;
          // success — item is dropped from the queue
        } catch {
          if (item.attempts < 10) {
            remaining.push(item);
          }
          // after 10 attempts we give up and drop it to avoid infinite retention
        }
      }
      saveQueue(remaining);
      setQueue(remaining);
    } finally {
      setFlushing(false);
    }
  }, [flushing]);

  // Auto-flush whenever we come back online and the queue isn't empty
  useEffect(() => {
    if (online && queue.length > 0) {
      void flush();
    }
  }, [online, queue.length, flush]);

  return {
    queue,
    queueCount: queue.length,
    online,
    flushing,
    enqueue,
    flush,
  };
}
