"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createGoal } from "../actions";
import { goalSchema, type GoalInput } from "../schemas";

type Area = { id: string; name: string };
type Parent = { id: string; title: string; period_type: string };

export function GoalForm({ areas, parents = [] }: { areas: Area[]; parents?: Parent[] }) {
  const [message, setMessage] = useState("");
  const { control, register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm<GoalInput>({
    resolver: zodResolver(goalSchema),
    defaultValues: { title: "", periodType: "year", metricType: "tasks", startDate: new Date().toISOString().slice(0, 10), dueDate: `${new Date().getFullYear()}-12-31`, lifeAreaId: areas[0]?.id ?? "" },
  });
  const selectedArea = useWatch({ control, name: "lifeAreaId" });
  const selectedAreaName = areas.find((area) => area.id === selectedArea)?.name.toLowerCase() ?? "career";
  const templates: Record<string, { title: string; why: string; metricType: GoalInput["metricType"]; targetValue: number; unit: string }> = {
    career: { title: "Build a recognised personal brand", why: "Ship useful work consistently and make it visible.", metricType: "count", targetValue: 50, unit: "posts" },
    spiritual: { title: "Build a steady devotion rhythm", why: "Make time for scripture, prayer and reflection each week.", metricType: "streak", targetValue: 5, unit: "days per week" },
    finance: { title: "Reach my savings target", why: "Create room for future choices through regular saving.", metricType: "amount", targetValue: 1000000, unit: "kobo" },
    social: { title: "Invest in important relationships", why: "Make time for the people I care about.", metricType: "count", targetValue: 12, unit: "check-ins" },
  };
  async function submit(value: GoalInput) {
    setMessage("");
    const result = await createGoal(value);
    if (!result.ok) { setMessage(result.error); return; }
    reset();
    setMessage("Goal created.");
  }
  return <form className="goal-form" onSubmit={handleSubmit(submit)} noValidate>
    <div className="goal-form-grid">
      <div className="field"><label htmlFor="goal-title">Goal title</label><input id="goal-title" {...register("title")} aria-invalid={!!errors.title} />{errors.title && <p className="field-error">{errors.title.message}</p>}</div>
      <div className="field"><label htmlFor="goal-area">Life area</label><select id="goal-area" {...register("lifeAreaId")}>{areas.map((area) => <option value={area.id} key={area.id}>{area.name}</option>)}</select></div>
      <div className="field"><label htmlFor="goal-period">Period</label><select id="goal-period" {...register("periodType")}><option value="year">Year</option><option value="quarter">Quarter</option><option value="month">Month</option><option value="week">Week</option></select></div>
      {parents.length > 0 && <div className="field"><label htmlFor="goal-parent">Parent goal</label><select id="goal-parent" {...register("parentGoalId")}><option value="">No parent</option>{parents.map((goal) => <option value={goal.id} key={goal.id}>{goal.title} · {goal.period_type}</option>)}</select></div>}
      <div className="field"><label htmlFor="goal-start">Start date</label><input id="goal-start" type="date" {...register("startDate")} /></div>
      <div className="field"><label htmlFor="goal-due">Due date</label><input id="goal-due" type="date" {...register("dueDate")} /></div>
      <div className="field"><label htmlFor="goal-metric">Progress metric</label><select id="goal-metric" {...register("metricType")}><option value="tasks">Linked tasks</option><option value="count">Count</option><option value="amount">Amount</option><option value="streak">Streak</option></select></div>
      <div className="field"><label htmlFor="goal-target">Target value</label><input id="goal-target" type="number" min="0.01" step="any" {...register("targetValue", { setValueAs: (value) => value === "" ? undefined : Number(value) })} /></div>
      <div className="field"><label htmlFor="goal-unit">Unit</label><input id="goal-unit" maxLength={40} {...register("unit")} /></div>
    </div>
    {templates[selectedAreaName] && <button className="template-button" type="button" onClick={() => {
      const template = templates[selectedAreaName];
      setValue("title", template.title, { shouldValidate: true });
      setValue("why", template.why);
      setValue("metricType", template.metricType);
      setValue("targetValue", template.targetValue);
      setValue("unit", template.unit);
    }}>Use {selectedAreaName} template</button>}
    <div className="field"><label htmlFor="goal-why">Why it matters</label><textarea id="goal-why" rows={3} {...register("why")} /></div>
    {message && <p role="status" className="form-success">{message}</p>}
    <button className="auth-submit" type="submit" disabled={isSubmitting || areas.length === 0}>{isSubmitting ? "Saving…" : "Create goal"}</button>
  </form>;
}
