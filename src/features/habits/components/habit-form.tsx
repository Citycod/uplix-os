"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { archiveHabit, createHabit, restoreHabit, setHabitLog, updateHabit } from "../actions";
import { habitSchema, type HabitInput } from "../schemas";

type Area = { id: string; name: string; is_private: boolean };
type ExistingHabit = HabitInput & { id: string; active: boolean; weekdays: number[]; targetPerWeek?: number };
const weekdayChoices = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [7, "Sun"]] as const;

export function HabitForm({ areas, habit }: { areas: Area[]; habit?: ExistingHabit }) {
  const [message, setMessage] = useState("");
  const { control, register, handleSubmit, setValue, reset, formState: { errors, isSubmitting } } = useForm<HabitInput>({
    resolver: zodResolver(habitSchema),
    defaultValues: habit ? {
      name: habit.name, lifeAreaId: habit.lifeAreaId, scheduleType: habit.scheduleType,
      weekdays: habit.weekdays ?? [], targetPerWeek: habit.targetPerWeek, isPrivate: habit.isPrivate,
    } : {
      name: "", lifeAreaId: areas[0]?.id ?? "", scheduleType: "daily", weekdays: [],
      isPrivate: areas[0]?.is_private ?? false,
    },
  });
  const schedule = useWatch({ control, name: "scheduleType" });
  const weekdays = useWatch({ control, name: "weekdays" }) ?? [];
  async function submit(value: HabitInput) {
    setMessage("");
    const result = habit ? await updateHabit({ ...value, habitId: habit.id }) : await createHabit(value);
    if (!result.ok) { setMessage(result.error); return; }
    setMessage(habit ? "Habit updated." : "Habit created.");
    if (!habit) reset({ name: "", lifeAreaId: areas[0]?.id ?? "", scheduleType: "daily", weekdays: [], isPrivate: areas[0]?.is_private ?? false });
  }
  async function archive() {
    if (!habit) return;
    const result = await archiveHabit({ habitId: habit.id });
    setMessage(result.ok ? "Habit archived. Its history is still saved." : result.error);
  }
  return <form className={habit ? "habit-form habit-edit-form" : "habit-form"} onSubmit={handleSubmit(submit)} noValidate>
    <div className="field"><label htmlFor={`habit-name-${habit?.id ?? "new"}`}>Habit name</label><input id={`habit-name-${habit?.id ?? "new"}`} {...register("name")} aria-invalid={!!errors.name} />{errors.name && <p className="field-error">{errors.name.message}</p>}</div>
    <div className="habit-form-row"><div className="field"><label htmlFor={`habit-area-${habit?.id ?? "new"}`}>Life area</label><select id={`habit-area-${habit?.id ?? "new"}`} {...register("lifeAreaId")} onChange={(event) => {
      const area = areas.find((item) => item.id === event.target.value);
      setValue("lifeAreaId", event.target.value, { shouldValidate: true });
      if (area?.is_private) setValue("isPrivate", true);
    }}>{areas.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}</select></div>
      <div className="field"><label htmlFor={`habit-schedule-${habit?.id ?? "new"}`}>Schedule</label><select id={`habit-schedule-${habit?.id ?? "new"}`} {...register("scheduleType")}><option value="daily">Every day</option><option value="weekdays">Selected weekdays</option><option value="times_per_week">Times per week</option></select></div></div>
    {schedule === "weekdays" && <fieldset className="weekday-picker"><legend>Choose days</legend><div>{weekdayChoices.map(([value, label]) => <label key={value}><input type="checkbox" checked={weekdays.includes(value)} onChange={(event) => {
      const next = event.target.checked ? [...weekdays, value] : weekdays.filter((day) => day !== value);
      setValue("weekdays", next.sort((a, b) => a - b), { shouldValidate: true });
    }} />{label}</label>)}</div></fieldset>}
    {schedule === "times_per_week" && <div className="field"><label htmlFor={`habit-target-${habit?.id ?? "new"}`}>Target per week</label><input id={`habit-target-${habit?.id ?? "new"}`} type="number" min="1" max="7" {...register("targetPerWeek", { setValueAs: (value) => value === "" ? undefined : Number(value) })} /></div>}
    <label className="habit-private-toggle"><input type="checkbox" {...register("isPrivate")} /><span><strong>Keep this habit private</strong><small>Private habits stay out of shared stats. Spiritual is private by default.</small></span></label>
    {message && <p className="form-success" role="status">{message}</p>}
    <div className="habit-form-actions"><button className="secondary-button" type="submit" disabled={isSubmitting || areas.length === 0}>{isSubmitting ? "Saving…" : habit ? "Save habit" : "Create habit"}</button>{habit && <button className="text-button" type="button" onClick={archive}>Archive habit</button>}</div>
  </form>;
}

export function HabitCheckButton({ habitId, day, done }: { habitId: string; day: string; done: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function toggle() {
    setBusy(true); setMessage("");
    const result = await setHabitLog({ habitId, logDate: day, done: !done });
    if (!result.ok) setMessage(result.error);
    setBusy(false);
  }
  return <span className="habit-check-wrap"><button className={done ? "habit-check is-done" : "habit-check"} type="button" aria-label={done ? "Undo habit check-in" : "Check in habit"} aria-pressed={done} disabled={busy} onClick={toggle}>{done ? "✓" : ""}</button>{message && <small role="status">{message}</small>}</span>;
}

export function RestoreHabitButton({ habitId, habitName }: { habitId: string; habitName: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function restore() {
    setBusy(true);
    const result = await restoreHabit({ habitId });
    setMessage(result.ok ? "Restored" : result.error);
    setBusy(false);
  }
  return <span><button className="text-button" type="button" aria-label={`Restore ${habitName}`} onClick={restore} disabled={busy}>{busy ? "Restoring…" : "Restore"}</button>{message && <small role="status">{message}</small>}</span>;
}
