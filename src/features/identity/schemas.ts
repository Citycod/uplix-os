import { z } from "zod";

export const emailSchema = z.email("Enter a valid email address.");
const passwordSchema = z.string().min(8, "Use at least 8 characters.");

export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(80, "Keep your name under 80 characters."),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password.") });
export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({ password: passwordSchema });

function validTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const settingsSchema = z.object({
  name: z.string().trim().min(1, "Enter a workspace name.").max(80, "Keep the name under 80 characters."),
  timezone: z.string().refine(validTimeZone, "Choose a valid timezone."),
  currency: z.string().regex(/^[A-Z]{3}$/, "Choose a three-letter currency code."),
});

export const deleteAccountSchema = z.object({
  confirmationEmail: z.string().trim().email().max(320),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
