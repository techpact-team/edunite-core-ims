/**
 * attendance-offline — plain (non-hook) offline attendance cache.
 *
 * Durable store is IndexedDB (per the offline attendance requirement);
 * localStorage acts as a synchronous mirror so components can read the
 * queue without async plumbing. On start-up the IndexedDB store is the
 * authority: if the localStorage mirror is missing/evicted it is restored
 * from IndexedDB. Successfully synced items are archived (never silently
 * discarded) in a separate IndexedDB store.
 */

const STORAGE_KEY = "emis_offline_attendance_queue";
const DB_NAME = "emis_attendance_offline";
const DB_VERSION = 1;
const QUEUE_STORE = "queue";
const ARCHIVE_STORE = "archive";
const ARCHIVE_LIMIT = 50;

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
  void replaceQueueInIdb(queue);
}

/* ---------- IndexedDB durable store ---------- */

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(ARCHIVE_STORE)) {
        db.createObjectStore(ARCHIVE_STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

async function replaceQueueInIdb(queue: OfflineAttendanceItem[]): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction(QUEUE_STORE, "readwrite");
      const store = t.objectStore(QUEUE_STORE);
      store.clear();
      for (const item of queue) store.put(item);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error ?? new Error("IndexedDB write failed"));
    });
    db.close();
  } catch {
    // IndexedDB unavailable/blocked — localStorage mirror still holds the queue
  }
}

async function getAllFrom(storeName: string): Promise<OfflineAttendanceItem[]> {
  try {
    const db = await openDb();
    const result = await new Promise<OfflineAttendanceItem[]>((resolve, reject) => {
      const t = db.transaction(storeName, "readonly");
      const req = t.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as OfflineAttendanceItem[]) ?? []);
      req.onerror = () => reject(req.error ?? new Error("IndexedDB read failed"));
    });
    db.close();
    return result;
  } catch {
    return [];
  }
}

/**
 * Restore the localStorage mirror from IndexedDB if it was evicted.
 * Call once on mount; safe to call repeatedly.
 */
export async function hydrateOfflineQueue(): Promise<void> {
  if (loadQueue().length > 0) return;
  const persisted = await getAllFrom(QUEUE_STORE);
  if (persisted.length > 0) saveQueue(persisted);
}

/**
 * Archive (rather than discard) an item after it leaves the active queue,
 * keeping the last ARCHIVE_LIMIT synced/rejected events for audit.
 */
export async function archiveSyncedItem(item: OfflineAttendanceItem): Promise<void> {
  try {
    const archived = await getAllFrom(ARCHIVE_STORE);
    archived.push(item);
    archived.sort((a, b) => a.createdAt - b.createdAt);
    const trimmed = archived.slice(-ARCHIVE_LIMIT);
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction(ARCHIVE_STORE, "readwrite");
      const store = t.objectStore(ARCHIVE_STORE);
      store.clear();
      for (const entry of trimmed) store.put(entry);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error ?? new Error("IndexedDB write failed"));
    });
    db.close();
  } catch {
    // best-effort archive only
  }
}

export function getOfflineQueue(): OfflineAttendanceItem[] {
  return loadQueue();
}

export function enqueueOffline(
  payload: Record<string, unknown>,
  op: "insert" | "update",
  attendanceId?: string,
  staffId?: string,
  attendanceDate?: string,
): void {
  const queue = loadQueue();
  queue.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    staffId: staffId ?? "",
    attendanceDate: attendanceDate ?? new Date().toISOString().slice(0, 10),
    payload,
    op,
    attendanceId,
    createdAt: Date.now(),
    attempts: 0,
  });
  saveQueue(queue);
}

export interface FlushResult {
  ok: boolean;
  error?: string;
}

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
        else
          void archiveSyncedItem({
            ...item,
            payload: { ...item.payload, _rejected: result.error },
          });
        continue;
      }
      // success — archive for audit, drop from active queue
      void archiveSyncedItem(item);
    } catch {
      if (item.attempts < 10) remaining.push(item);
    }
  }
  saveQueue(remaining);
}
