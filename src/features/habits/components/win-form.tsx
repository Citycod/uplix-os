"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { addManualWin } from "../actions";
import { addTaskAsWin } from "../actions";
import { manualWinSchema, type ManualWinInput } from "../schemas";

export function ManualWinForm({ day, areas }: { day: string; areas: { id: string; name: string }[] }) {
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ManualWinInput>({
    resolver: zodResolver(manualWinSchema), defaultValues: { title: "", achievedOn: day },
  });
  async function submit(value: ManualWinInput) {
    const result = await addManualWin(value);
    setMessage(result.ok ? "Win added." : result.error);
    if (result.ok) reset({ title: "", achievedOn: day });
  }
  return <form className="manual-win-form" onSubmit={handleSubmit(submit)} noValidate>
    <div className="field"><label htmlFor="win-title">What went well?</label><input id="win-title" {...register("title")} aria-invalid={!!errors.title} placeholder="Ship a feature, keep a promise…" />{errors.title && <p className="field-error">{errors.title.message}</p>}</div>
    <div className="win-form-row"><div className="field"><label htmlFor="win-area">Life area</label><select id="win-area" {...register("lifeAreaId")}><option value="">No area</option>{areas.map((area) => <option value={area.id} key={area.id}>{area.name}</option>)}</select></div><div className="field"><label htmlFor="win-date">Achieved on</label><input id="win-date" type="date" max={day} {...register("achievedOn")} /></div></div>
    {message && <p className={message === "Win added." ? "form-success" : "form-error"} role="status">{message}</p>}
    <button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Add win"}</button>
  </form>;
}

export function AddTaskAsWinButton({ taskId }: { taskId: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function addWin() {
    setBusy(true); setMessage("");
    const result = await addTaskAsWin({ taskId });
    setMessage(result.ok ? result.duplicate ? "Already in wins." : "Added to wins." : result.error);
    setBusy(false);
  }
  return <span className="task-win-control"><button className="text-button" type="button" disabled={busy} onClick={addWin}>{busy ? "Saving…" : "Add as win"}</button>{message && <small role="status">{message}</small>}</span>;
}
