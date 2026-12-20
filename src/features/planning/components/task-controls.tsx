"use client";

import { startTransition, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createTask, setTaskCompleted } from "@/features/goals/actions";
import { pinTodayTask, rescheduleTask, resolveTaskRollover, rollOverdueTasks } from "../actions";
import { taskSchema, type TaskInput } from "@/features/goals/schemas";

export function RolloverRunner({ day }: { day: string }) {
  useEffect(() => {
    startTransition(() => {
      void rollOverdueTasks({ day });
    });
  }, [day]);
  return null;
}

export function TaskQuickAdd({ day, goals }: { day: string; goals: { id: string; title: string }[] }) {
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<TaskInput>({
    resolver: zodResolver(taskSchema),
    defaultValues: { title: "", dueDate: day, priority: "normal", goalIds: [] },
  });
  async function submit(value: TaskInput) {
    setMessage("");
    const result = await createTask(value);
    if (!result.ok) { setMessage(result.error); return; }
    reset({ title: "", dueDate: day, priority: "normal", goalIds: [] });
    setMessage("Task added to your day.");
  }
  return <form className="quick-task-form" onSubmit={handleSubmit(submit)} noValidate>
    <div className="field"><label htmlFor="quick-task-title">Next action</label><input id="quick-task-title" placeholder="What needs doing?" {...register("title")} aria-invalid={!!errors.title} />{errors.title && <p className="field-error">{errors.title.message}</p>}</div>
    <div className="quick-task-options"><div className="field"><label htmlFor="quick-task-due">Due date</label><input id="quick-task-due" type="date" {...register("dueDate")} /></div><div className="field"><label htmlFor="quick-task-priority">Priority</label><select id="quick-task-priority" {...register("priority")}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></div></div>
    {goals.length > 0 && <fieldset className="goal-picker"><legend>Connect to a goal</legend><div className="quick-goal-options">{goals.map((goal) => <label key={goal.id}><input type="checkbox" value={goal.id} {...register("goalIds")} />{goal.title}</label>)}</div></fieldset>}
    {message && <p className={message.includes("added") ? "form-success" : "form-error"} role="status">{message}</p>}
    <button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "Adding…" : "Add task"}</button>
  </form>;
}

export function TaskDoneButton({ taskId, completed }: { taskId: string; completed: boolean }) {
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    await setTaskCompleted({ taskId, completed: !completed });
    setBusy(false);
  }
  return <button className="task-toggle" type="button" disabled={busy} aria-pressed={completed} aria-label={completed ? "Reopen task" : "Complete task"} onClick={toggle}>{completed ? "✓" : ""}</button>;
}

export function PinTaskButton({ taskId, day, pinned }: { taskId: string; day: string; pinned: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function toggle() {
    setBusy(true); setMessage("");
    const result = await pinTodayTask({ taskId, day, pinned: !pinned });
    if (!result.ok) setMessage(result.error);
    setBusy(false);
  }
  return <span className="pin-control"><button type="button" className={pinned ? "pin-button is-pinned" : "pin-button"} aria-pressed={pinned} disabled={busy} onClick={toggle}>{pinned ? "Pinned" : "Pin to Top 3"}</button>{message && <span className="pin-message" role="status">{message}</span>}</span>;
}

export function RolloverDecision({ taskId, title, day }: { taskId: string; title: string; day: string }) {
  const router = useRouter();
  const [date, setDate] = useState(day);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function choose(choice: "do" | "drop") {
    setBusy(true); setMessage("");
    const result = await resolveTaskRollover({ taskId, day, choice });
    if (result.ok) router.refresh(); else setMessage(result.error);
    setBusy(false);
  }
  async function reschedule() {
    setBusy(true); setMessage("");
    const result = await resolveTaskRollover({ taskId, day, choice: "reschedule", rescheduleDate: date });
    if (result.ok) router.refresh(); else setMessage(result.error);
    setBusy(false);
  }
  return <section className="rollover-decision" aria-label={`Choose what to do with ${title}`}>
    <div><strong>{title}</strong><p>This task has carried over three times. Choose what happens next.</p></div>
    <div className="rollover-actions"><button className="secondary-button" type="button" disabled={busy} onClick={() => choose("do")}>Do it today</button><label>Reschedule<input aria-label={`Reschedule ${title}`} type="date" min={day} value={date} onChange={(event) => setDate(event.target.value)} /></label><button className="secondary-button" type="button" disabled={busy} onClick={reschedule}>Save date</button><button className="text-button" type="button" disabled={busy} onClick={() => choose("drop")}>Drop task</button></div>
    {message && <p role="status" className="form-error">{message}</p>}
  </section>;
}

export function TaskRescheduleControl({ taskId, currentDate }: { taskId: string; currentDate: string }) {
  const [date, setDate] = useState(currentDate);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true); setMessage("");
    const result = await rescheduleTask({ taskId, dueDate: date });
    setMessage(result.ok ? "Date saved." : result.error);
    setBusy(false);
  }
  return <details className="task-reschedule"><summary>Move</summary><div><label htmlFor={`reschedule-${taskId}`}>New date</label><input id={`reschedule-${taskId}`} type="date" value={date} onChange={(event) => setDate(event.target.value)} /><button className="secondary-button" type="button" disabled={busy || !date} onClick={save}>{busy ? "Saving…" : "Save"}</button></div>{message && <small role="status">{message}</small>}</details>;
}
