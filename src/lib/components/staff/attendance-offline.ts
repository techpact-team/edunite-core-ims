/**
 * attendance-offline — plain (non-hook) offline attendance cache.
 *
 * Stores attendance submissions in localStorage when offline and flushes
 * them to Cloud when the connection restores. Idempotent and safe to run
 * repeatedly.
 *
 * StaffAttendanceTab imports these helpers directly (rather than the React
 * hook in useOfflineAttendanceQueue.ts) so the cache can be read/written
 * from event handlers without extra hook wiring.
 */

const STORAGE_KEY = "emis_offline_attendance_queue";

export interface OfflineAttendanceItem {
  id: string;
  staffId: string;
  attendanceDate: string;
  payload: Record<string, unknown>;
  op: "insert" | "update";
  attendanceId: string | undefined;
  createdAt: number;
  attempts: number;
}

export function isOnline(): boolean {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

function loadQueue(): OfflineAttendanceItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineAttendanceItem[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(queue: OfflineAttendanceItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // storage may be full or unavailable; fail silently
  }
}

export function getOfflineQueue(): OfflineAttendanceItem[] {
  return loadQueue();
}

export function enqueueOffline(
  payload: Record<string, unknown>,
  op: "insert" | "update",
  attendanceId: string | undefined,
): void {
  const staffId = (payload["staff_id"] as string | undefined) ?? "unknown";
  const attendanceDate = (payload["attendance_date"] as string | undefined) ?? "unknown";
  const queue = loadQueue().filter(
    (q) => q.attendanceDate !== attendanceDate || q.staffId !== staffId,
  );
  const item: OfflineAttendanceItem = {
    id: `${staffId}-${attendanceDate}-${Date.now()}`,
    staffId,
    attendanceDate,
    payload,
    op,
    attendanceId,
    createdAt: Date.now(),
    attempts: 0,
  };
  queue.push(item);
  saveQueue(queue);
}

type FlushResult = { ok: true } | { ok: false; error: string };

export async function flushOfflineQueue(
  retry: (item: OfflineAttendanceItem) => Promise<FlushResult>,
): Promise<void> {
  const current = loadQueue();
  if (current.length === 0) return;
  const remaining: OfflineAttendanceItem[] = [];
  for (const item of current) {
    item.attempts += 1;
    try {
      const result = await retry(item);
      if (!result.ok) {
        if (item.attempts < 10) remaining.push(item);
        continue;
      }
      // success — item dropped from queue
    } catch {
      if (item.attempts < 10) remaining.push(item);
    }
  }
  saveQueue(remaining);
}
