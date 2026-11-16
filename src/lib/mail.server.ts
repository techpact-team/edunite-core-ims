/**
 * Hostinger mail helper. Server-only.
 *
 * The @hostinger/sdk package exposes mailbox management (list, create, delete,
 * password change), aliases, forwarders, logs and webhooks. It has no endpoint
 * for sending a transactional message, so this function cannot deliver email
 * yet. It returns an explicit failure instead of reporting a fake success.
 */
export type SendMailResult = {
  success: boolean;
  messageId?: string;
  error?: string;
};

export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  void opts;
  console.error(
    "[Hostinger Mail API] No transactional send endpoint is available in @hostinger/sdk.",
  );
  return {
    success: false,
    error:
      "Email sending is not available: the Hostinger Mail API does not provide a send endpoint for info@edunite2serve.org. Use Hostinger SMTP or another sending service.",
  };
}
