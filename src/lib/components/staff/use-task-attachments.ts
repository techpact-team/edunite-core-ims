/**
 * useTaskAttachments — Cloud Storage-backed document attachments for tasks
 * and work plans.
 *
 * Files of any size (up to the bucket limit) and any type except video are
 * uploaded to the private `emis-attachments` bucket under a per-user path, and
 * only their metadata is persisted to the `emis_staff_tasks.attachments` jsonb
 * column. Downloads are issued short-lived signed URLs.
 */
import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface TaskAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  storagePath: string;
  uploadedAt: string;
}

const BUCKET = "emis-attachments";

/** Reject only video (and obviously-executable) types; allow everything else. */
const BLOCKED_MIME_PREFIXES = ["video/"];
const BLOCKED_EXTENSIONS = ["exe", "bat", "cmd", "sh", "msi", "apk", "com", "scr"];

export interface AttachmentUploadResult {
  ok: boolean;
  attachment?: TaskAttachment;
  error?: string | undefined;
}

function getExt(name: string): string {
  const parts = name.split(".");
  return parts.length > 1 ? (parts.pop() ?? "").toLowerCase() : "";
}

export function validateAttachment(file: File): { ok: boolean; error?: string } {
  const ext = getExt(file.name);
  if (file.size === 0) return { ok: false, error: `${file.name} is empty.` };
  if (BLOCKED_EXTENSIONS.includes(ext)) {
    return { ok: false, error: `.${ext} files are blocked for security.` };
  }
  if (file.type && BLOCKED_MIME_PREFIXES.some((p) => file.type.startsWith(p))) {
    return { ok: false, error: `Video files are not allowed.` };
  }
  // Some systems report video mime for non-video containers — also block by
  // extension for common video formats.
  const videoExts = ["mp4", "mov", "avi", "mkv", "webm", "flv", "wmv", "m4v", "mpg", "mpeg", "3gp"];
  if (videoExts.includes(ext)) {
    return { ok: false, error: `Video files (.${ext}) are not allowed.` };
  }
  return { ok: true };
}

export interface UseTaskAttachmentsOptions {
  /** Persisted attachments on the current record (so downloads work on edit). */
  attachments?: TaskAttachment[];
}

export function useTaskAttachments(options: UseTaskAttachmentsOptions = {}) {
  const [attachments, setAttachments] = useState<TaskAttachment[]>(options.attachments ?? []);
  const [uploading, setUploading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (active && data.user?.id) setUserId(data.user.id);
      } catch {}
    })();
    return () => {
      active = false;
    };
  }, []);

  // Keep local state in sync when the parent loads an existing record.
  useEffect(() => {
    if (options.attachments) setAttachments(options.attachments);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.attachments?.length]);

  const upload = useCallback(
    async (file: File, folder: string): Promise<AttachmentUploadResult> => {
      if (!userId) {
        return { ok: false, error: "You must be signed in to upload documents." };
      }
      const v = validateAttachment(file);
      if (!v.ok) return { ok: false, error: v.error };

      setUploading(true);
      try {
        const ext = getExt(file.name);
        const safeName =
          file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) + (ext ? `.${ext}` : "");
        const path = `${userId}/${folder}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}-${safeName}`;

        const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type || "application/octet-stream",
        });
        if (upErr) {
          return { ok: false, error: upErr.message || "Upload failed." };
        }

        const att: TaskAttachment = {
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          storagePath: path,
          uploadedAt: new Date().toISOString(),
        };
        setAttachments((prev) => [...prev, att]);
        return { ok: true, attachment: att };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Upload failed." };
      } finally {
        setUploading(false);
      }
    },
    [userId],
  );

  const remove = useCallback((id: string) => {
    setAttachments((prev) => {
      const target = prev.find((a) => a.id === id);
      if (target) {
        // best-effort delete from storage; metadata removal is the source of truth
        void supabase.storage.from(BUCKET).remove([target.storagePath]);
      }
      return prev.filter((a) => a.id !== id);
    });
  }, []);

  const signedUrl = useCallback(async (att: TaskAttachment): Promise<string | null> => {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(att.storagePath, 300);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  }, []);

  const download = useCallback(
    async (att: TaskAttachment) => {
      const url = await signedUrl(att);
      if (!url) return;
      const a = document.createElement("a");
      a.href = url;
      a.download = att.name;
      a.rel = "noopener";
      a.target = "_blank";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },
    [signedUrl],
  );

  return {
    attachments,
    setAttachments,
    uploading,
    upload,
    remove,
    download,
    signedUrl,
  };
}

export function humanFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
