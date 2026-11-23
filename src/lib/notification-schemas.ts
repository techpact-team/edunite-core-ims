import { z } from "zod";

/**
 * Client-safe notification schemas shared between the server-only
 * notification service and the server-function wrappers. Kept separate so
 * `.functions.ts` files never import runtime values from `.server.ts` modules
 * (which would pull server-only code into the client bundle).
 */

/** RFC-style email validation used by the notification service. */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const announcementSchema = z.object({
  title: z.string().min(3).max(120),
  message: z.string().min(3).max(4000),
  /** Unique key so a retry or double-click never re-sends the same message. */
  idempotencyKey: z.string().min(8).max(80),
});

export type AnnouncementInput = z.infer<typeof announcementSchema>;

/** Serializable delivery summary returned by the broadcast server function. */
export type AnnouncementDelivery = {
  emailed: number;
  inAppCount: number;
  failures: string[];
};

export type AnnouncementResult = {
  ok: boolean;
  recipientCount?: number | undefined;
  error?: string | undefined;
  delivery?: AnnouncementDelivery | undefined;
};

