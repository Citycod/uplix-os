"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { updateWorkspaceSettings } from "../actions";
import { settingsSchema, type SettingsInput } from "../schemas";

export function SettingsForm({ initial }: { initial: SettingsInput }) {
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema), defaultValues: initial, mode: "onBlur",
  });

  async function submit(value: SettingsInput) {
    setMessage(null);
    const result = await updateWorkspaceSettings(value);
    setMessage(result.ok
      ? { kind: "success", text: "Settings saved." }
      : { kind: "error", text: result.error });
  }

  return (
    <form className="settings-form" onSubmit={handleSubmit(submit)} noValidate>
      <div className="field"><label htmlFor="workspace-name">Workspace name</label><input id="workspace-name" aria-invalid={!!errors.name} aria-describedby={errors.name ? "workspace-name-error" : undefined} {...register("name")} />{errors.name && <p id="workspace-name-error" className="field-error">{errors.name.message}</p>}</div>
      <div className="field"><label htmlFor="workspace-timezone">Timezone</label><select id="workspace-timezone" aria-invalid={!!errors.timezone} aria-describedby={errors.timezone ? "workspace-timezone-error" : undefined} {...register("timezone")}><option value="Africa/Lagos">Africa/Lagos</option><option value="UTC">UTC</option><option value="Europe/London">Europe/London</option><option value="America/New_York">America/New_York</option></select>{errors.timezone && <p id="workspace-timezone-error" className="field-error">{errors.timezone.message}</p>}</div>
      <div className="field"><label htmlFor="workspace-currency">Default currency</label><select id="workspace-currency" aria-invalid={!!errors.currency} aria-describedby={errors.currency ? "workspace-currency-error" : undefined} {...register("currency")}><option value="NGN">NGN · Nigerian naira</option><option value="USD">USD · US dollar</option><option value="GBP">GBP · British pound</option><option value="EUR">EUR · Euro</option></select>{errors.currency && <p id="workspace-currency-error" className="field-error">{errors.currency.message}</p>}</div>
      {message && <p className={message.kind === "error" ? "form-error" : "form-success"} role="status">{message.text}</p>}
      <button className="auth-submit settings-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
