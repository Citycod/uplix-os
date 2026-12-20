"use client";

import { useState } from "react";
import { createMilestone, setMilestoneCompleted } from "../actions";

export function MilestoneForm({ goalId }: { goalId: string }) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const result = await createMilestone({ goalId, title, ...(dueDate ? { dueDate } : {}) });
    if (result.ok) { setTitle(""); setDueDate(""); setMessage("Milestone added."); }
    else setMessage(result.error);
    setBusy(false);
  }
  return <form className="milestone-form" onSubmit={submit}>
    <div className="field"><label htmlFor="milestone-title">Milestone</label><input id="milestone-title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={200} /></div>
    <div className="field"><label htmlFor="milestone-due">Due date</label><input id="milestone-due" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></div>
    <button className="secondary-button" type="submit" disabled={busy}>{busy ? "Adding…" : "Add milestone"}</button>
    {message && <p className="form-success" role="status">{message}</p>}
  </form>;
}

export function MilestoneStatusButton({ goalId, milestoneId, completed }: { goalId: string; milestoneId: string; completed: boolean }) {
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    await setMilestoneCompleted({ goalId, milestoneId, completed: !completed });
    setBusy(false);
  }
  return <button className="task-toggle" type="button" aria-label={completed ? "Reopen milestone" : "Complete milestone"} aria-pressed={completed} disabled={busy} onClick={toggle}>{completed ? "✓" : ""}</button>;
}
