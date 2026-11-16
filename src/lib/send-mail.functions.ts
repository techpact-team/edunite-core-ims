import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const sendEmailSchema = z.object({
  to: z.string().email(),
  subject: z.string().min(1),
  html: z.string().min(1),
  text: z.string().optional(),
  category: z.string().optional(),
  relatedRef: z.string().optional(),
});

export const sendMailFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => sendEmailSchema.parse(data))
  .handler(async ({ data }) => {
    const { sendMail } = await import("./mail.server");
    const res = await sendMail({
      to: data.to,
      subject: data.subject,
      html: data.html,
      text: data.text ?? undefined,
    });
    // Surface the category and related reference in the returned log shape so
    // callers can persist them. The transport never logs recovery tokens or
    // full password-reset URLs — only the opaque category/ref supplied here.
    return {
      success: res.success,
      messageId: res.messageId,
      error: res.error,
      category: data.category,
      relatedRef: data.relatedRef,
    };
  });
