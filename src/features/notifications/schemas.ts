import { z } from "zod";

export const pushSubscriptionSchema = z.object({
  endpoint: z.url().refine((value) => value.startsWith("https://"), "Push endpoints must use HTTPS."),
  p256dh: z.string().min(32).max(256),
  auth: z.string().min(8).max(128),
});

export const removePushSubscriptionSchema = z.object({
  endpoint: z.url().refine((value) => value.startsWith("https://"), "Push endpoints must use HTTPS."),
});

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;
