import { FileAttachment } from "./ims-types";

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/zip",
];

export const ALLOWED_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "csv",
  "ppt",
  "pptx",
  "jpg",
  "jpeg",
  "png",
  "webp",
  "zip",
];

export const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB cap for localStorage persistence

export interface FileValidationResult {
  ok: boolean;
  error?: string;
}

export function validateFile(file: File): FileValidationResult {
  if (file.size === 0) {
    return { ok: false, error: `${file.name} is empty.` };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const mb = (MAX_FILE_SIZE_BYTES / (1024 * 1024)).toFixed(0);
    return { ok: false, error: `${file.name} exceeds the ${mb} MB attachment limit.` };
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      ok: false,
      error: `.${ext} files are not permitted. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}.`,
    };
  }
  // Reject executable/script types that could masquerade as docs
  const blocked = ["exe", "bat", "cmd", "sh", "js", "ts", "html", "svg"];
  if (blocked.includes(ext)) {
    return { ok: false, error: `Executable or script files (.${ext}) are blocked for security.` };
  }
  if (file.type && !ALLOWED_MIME_TYPES.includes(file.type) && !file.type.startsWith("image/")) {
    // tolerate unknown content-type but still warn via extension check above
  }
  return { ok: true };
}

export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function humanFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function makeAttachment(file: File, dataUrl: string, category: string): FileAttachment {
  return {
    id: `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: file.name,
    mimeType: file.type || "application/octet-stream",
    size: file.size,
    dataUrl,
    category,
    uploadedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
  };
}

/** Trigger a real browser download for a persisted data-URL attachment. */
export function downloadAttachment(att: FileAttachment) {
  triggerDownload(att.dataUrl, att.name, att.mimeType);
}

/** Trigger a real browser download for a policy or doc by synthesising a text payload. */
export function downloadTextDocument(filename: string, content: string, mime = "application/pdf") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename, mime);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function triggerDownload(href: string, filename: string, _mime: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
