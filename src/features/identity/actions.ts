"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getCurrentWorkspace } from "./queries";
import {
  forgotPasswordSchema,
  deleteAccountSchema,
  loginSchema,
  resetPasswordSchema,
  settingsSchema,
  signUpSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type ResetPasswordInput,
  type SettingsInput,
  type SignUpInput,
} from "./schemas";

type ActionResult = { ok: true } | { ok: false; error: string };

function invalid(error: string): ActionResult {
  return { ok: false, error };
}

function callbackUrl(next?: string) {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const url = new URL("/auth/callback", base);
  if (next) url.searchParams.set("next", next);
  return url.toString();
}

export async function signUp(input: SignUpInput): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check your details.");

  const client = await createClient();
  const { error } = await client.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: callbackUrl(),
    },
  });
  return error ? invalid(error.message) : { ok: true };
}

export async function signIn(input: LoginInput): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check your details.");
  const client = await createClient();
  const { error } = await client.auth.signInWithPassword(parsed.data);
  return error ? invalid(error.message) : { ok: true };
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
  const client = await createClient();
  const { error } = await client.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: callbackUrl("/reset-password"),
  });
  return error ? invalid(error.message) : { ok: true };
}

export async function setNewPassword(input: ResetPasswordInput): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Choose a valid password.");
  const client = await createClient();
  const { data: { user }, error: userError } = await client.auth.getUser();
  if (userError || !user) return invalid("This reset link has expired. Request a new one.");
  const { error } = await client.auth.updateUser({ password: parsed.data.password });
  return error ? invalid(error.message) : { ok: true };
}

export async function updateWorkspaceSettings(input: SettingsInput): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check your settings.");

  let current: Awaited<ReturnType<typeof getCurrentWorkspace>>;
  try {
    current = await getCurrentWorkspace();
  } catch {
    return invalid("Sign in again before changing settings.");
  }
  const { client, workspace } = current;
  const { error } = await client
    .from("workspaces")
    .update({
      name: parsed.data.name,
      timezone: parsed.data.timezone,
      default_currency: parsed.data.currency,
    })
    .eq("id", workspace.id);
  if (error) return invalid("Settings could not be saved. Try again.");
  revalidatePath("/app/settings");
  return { ok: true };
}

export async function deleteOwnAccount(input: { confirmationEmail: string }): Promise<ActionResult> {
  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) return invalid("Enter the signed-in email to confirm account deletion.");
  let current: Awaited<ReturnType<typeof getCurrentWorkspace>>;
  try {
    current = await getCurrentWorkspace();
  } catch {
    return invalid("Sign in again before deleting your account.");
  }
  const { client, user, workspace } = current;
  if (!user.email || user.email.trim().toLowerCase() !== parsed.data.confirmationEmail.toLowerCase()) {
    return invalid("The email did not match. Nothing was deleted.");
  }
  const { data: ownedWorkspace, error: workspaceError } = await client.from("workspaces")
    .select("owner_id").eq("id", workspace.id).maybeSingle();
  if (workspaceError || ownedWorkspace?.owner_id !== user.id) {
    return invalid("Only the workspace owner can delete this account.");
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return invalid("Account deletion is not configured on the server.");
  const admin = createSupabaseClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return invalid("Account deletion failed. Your data was not removed.");
  try { await client.auth.signOut(); } catch { /* The auth user is already deleted. */ }
  redirect("/login");
}

export async function signOut() {
  const client = await createClient();
  await client.auth.signOut();
  redirect("/login");
}
