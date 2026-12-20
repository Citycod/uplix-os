"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createTask, setTaskCompleted, updateTask } from "../actions";
import { taskSchema, type TaskInput } from "../schemas";

type GoalOption = { id: string; title: string };
export function TaskForm({ goals, initialGoalId }: { goals: GoalOption[]; initialGoalId?: string }) {
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<TaskInput>({ resolver: zodResolver(taskSchema), defaultValues: { priority: "normal", goalIds: initialGoalId ? [initialGoalId] : [] } });
  async function submit(value: TaskInput) {
    setMessage("");
    const result = await createTask(value);
    if (!result.ok) { setMessage(result.error); return; }
    reset({ title: "", notes: "", priority: "normal", goalIds: initialGoalId ? [initialGoalId] : [] });
    setMessage("Task added.");
  }
  return <form className="task-form" onSubmit={handleSubmit(submit)} noValidate>
    <div className="field"><label htmlFor="task-title">Task</label><input id="task-title" {...register("title")} required /></div>
    <div className="field"><label htmlFor="task-notes">Notes</label><textarea id="task-notes" rows={2} {...register("notes")} /></div>
    <div className="task-form-grid"><div className="field"><label htmlFor="task-due">Due date</label><input id="task-due" type="date" {...register("dueDate")} /></div><div className="field"><label htmlFor="task-priority">Priority</label><select id="task-priority" {...register("priority")}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></div></div>
    <fieldset className="goal-picker"><legend>Link to goals</legend>{goals.length ? goals.map((goal) => <label key={goal.id}><input type="checkbox" value={goal.id} {...register("goalIds")} /> {goal.title}</label>) : <span className="muted-copy">Create a goal first.</span>}</fieldset>
    {message && <p role="status" className="form-success">{message}</p>}
    <button className="secondary-button" type="submit" disabled={isSubmitting || goals.length === 0}>{isSubmitting ? "Adding…" : "Add task"}</button>
  </form>;
}

export function CompleteTaskButton({ taskId, completed }: { taskId: string; completed: boolean }) {
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    await setTaskCompleted({ taskId, completed: !completed });
    setBusy(false);
  }
  return <button className="task-toggle" type="button" aria-label={completed ? "Reopen task" : "Complete task"} aria-pressed={completed} disabled={busy} onClick={toggle}>{completed ? "✓" : ""}</button>;
}

export function EditTaskForm({ task, goals, initialGoalIds }: {
  task: { id: string; title: string; notes: string | null; priority: string; due_date: string | null };
  goals: GoalOption[];
  initialGoalIds: string[];
}) {
  const [message, setMessage] = useState("");
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<TaskInput>({
    resolver: zodResolver(taskSchema),
    defaultValues: { title: task.title, notes: task.notes ?? "", priority: task.priority === "low" || task.priority === "high" ? task.priority : "normal", dueDate: task.due_date ?? undefined, goalIds: initialGoalIds },
  });
  async function submit(value: TaskInput) {
    const result = await updateTask({ ...value, taskId: task.id });
    setMessage(result.ok ? "Task updated." : result.error);
  }
  return <details className="task-edit"><summary>Edit task</summary><form className="task-form" onSubmit={handleSubmit(submit)} noValidate>
    <div className="field"><label htmlFor={`edit-task-${task.id}`}>Task title</label><input id={`edit-task-${task.id}`} {...register("title")} /></div>
    <div className="field"><label htmlFor={`edit-task-notes-${task.id}`}>Notes</label><textarea id={`edit-task-notes-${task.id}`} rows={2} {...register("notes")} /></div>
    <div className="field"><label htmlFor={`edit-task-due-${task.id}`}>Due date</label><input id={`edit-task-due-${task.id}`} type="date" {...register("dueDate")} /></div>
    <div className="field"><label htmlFor={`edit-task-priority-${task.id}`}>Priority</label><select id={`edit-task-priority-${task.id}`} {...register("priority")}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></div>
    <fieldset className="goal-picker"><legend>Linked goals</legend>{goals.map((goal) => <label key={goal.id}><input type="checkbox" value={goal.id} {...register("goalIds")} /> {goal.title}</label>)}</fieldset>
    {message && <p role="status" className="form-success">{message}</p>}
    <button className="secondary-button" type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save task"}</button>
  </form></details>;
}
