import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import nodemailer from "nodemailer";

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
    return sendMail({
      to: data.to,
      subject: data.subject,
      html: data.html,
      text: data.text,
    });
  });
