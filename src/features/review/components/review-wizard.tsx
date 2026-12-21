"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveWeeklyReview } from "../actions";
import { weeklyReviewSchema, type ReviewPriorityInput, type ReviewStats } from "../schemas";

type ReviewArea = { id: string; key: string; name: string; color: string; is_private: boolean; sort_order: number };
type SavedReview = { went_well: string; avoided: string; change_next: string } | null;
type SavedPriority = { id: string; life_area_id: string; title: string; sort_order: number; due_date: string | null; task_id: string | null };

export function ReviewWizard({ week, areas, stats, review, priorities }: {
  week: string; areas: ReviewArea[]; stats: ReviewStats[]; review: SavedReview; priorities: SavedPriority[];
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [wentWell, setWentWell] = useState(review?.went_well ?? "");
  const [avoided, setAvoided] = useState(review?.avoided ?? "");
  const [changeNext, setChangeNext] = useState(review?.change_next ?? "");
  const [items, setItems] = useState<ReviewPriorityInput[]>(priorities.map((item) => ({
    lifeAreaId: item.life_area_id, title: item.title, sortOrder: item.sort_order, dueDate: item.due_date ?? "",
  })));
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, startTransition] = useTransition();

  function addPriority(areaId: string) {
    const count = items.filter((item) => item.lifeAreaId === areaId).length;
    if (count >= 3) return;
    setItems((current) => [...current, { lifeAreaId: areaId, title: "", sortOrder: count + 1, dueDate: "" }]);
  }
  function updatePriority(index: number, key: "title" | "dueDate", value: string) {
    setItems((current) => current.map((item, i) => i === index ? { ...item, [key]: value } : item));
  }
  function removePriority(index: number) {
    const removed = items[index];
    if (!removed) return;
    const kept = items.filter((_, i) => i !== index);
    setItems(kept.map((item) => item.lifeAreaId === removed.lifeAreaId
      ? { ...item, sortOrder: kept.filter((candidate) => candidate.lifeAreaId === item.lifeAreaId).indexOf(item) + 1 }
      : item));
  }
  function submit() {
    setError(""); setSuccess("");
    const payload = { weekStart: week, wentWell, avoided, changeNext, priorities: items };
    const parsed = weeklyReviewSchema.safeParse(payload);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the review details."); return; }
    startTransition(async () => {
      const result = await saveWeeklyReview(parsed.data);
      if (!result.ok) { setError(result.error); return; }
      setSuccess(`Review saved. ${result.taskCount} new ${result.taskCount === 1 ? "priority is" : "priorities are"} on your task list.`);
      router.refresh();
    });
  }

  return <section className="review-wizard" aria-labelledby="review-step-title">
    <div className="review-stepper" aria-label={`Step ${step} of 3`}>
      {["The week", "Reflect", "Next week"].map((label, index) => <button type="button" key={label} className={step === index + 1 ? "is-current" : step > index + 1 ? "is-done" : ""} onClick={() => setStep(index + 1)}><span>{index + 1}</span>{label}</button>)}
    </div>
    {step === 1 && <div className="review-step-content">
      <p className="overline">STEP 1 · NOTICE THE FACTS</p><h2 id="review-step-title">Your week by area</h2><p className="muted-copy">Numbers give context. They do not grade you.</p>
      <div className="review-stats-grid">{areas.map((area) => {
        const row = stats.find((item) => item.life_area_id === area.id);
        return <article className="review-stat-card" key={area.id} style={{ "--area-color": area.color } as React.CSSProperties}>
          <h3><span className="habit-area-dot" />{area.name}</h3>
          {area.is_private && <span className="review-private-note">Private to you</span>}
          <dl>
            <div><dt>Tasks done</dt><dd>{row?.tasks_completed ?? 0}</dd></div>
            <div><dt>Open and overdue</dt><dd>{row?.tasks_open_overdue ?? 0}</dd></div>
            <div><dt>Habits kept</dt><dd>{row?.habit_done ?? 0} / {row?.habit_target ?? 0}</dd></div>
            <div><dt>Goals moved</dt><dd>{row?.goals_moved ?? 0}</dd></div>
            <div><dt>Neglected goals</dt><dd>{row?.goals_neglected ?? 0}</dd></div>
            <div><dt>Wins</dt><dd>{row?.wins_count ?? 0}</dd></div>
            {area.key === "social" ? <>
              <div><dt>People contacted in rhythm</dt><dd>{row?.people_contacted_in_rhythm ?? 0}</dd></div>
              <div><dt>People overdue</dt><dd>{row?.people_overdue ?? 0}</dd></div>
            </> : null}
            <div><dt>Pages read</dt><dd>{row?.pages_read ?? 0}</dd></div>
            <div><dt>Books finished</dt><dd>{row?.books_finished ?? 0}</dd></div>
          </dl>
        </article>;
      })}</div>
      <button className="auth-submit review-next" type="button" onClick={() => setStep(2)}>Reflect on the week</button>
    </div>}
    {step === 2 && <div className="review-step-content">
      <p className="overline">STEP 2 · BE HONEST WITH YOURSELF</p><h2 id="review-step-title">Three questions</h2><p className="muted-copy">Short answers are enough. This stays in your private workspace.</p>
      <div className="review-questions">
        <label>What went well?<textarea value={wentWell} maxLength={4000} onChange={(event) => setWentWell(event.target.value)} placeholder="Name something you want to repeat." /></label>
        <label>What did I avoid?<textarea value={avoided} maxLength={4000} onChange={(event) => setAvoided(event.target.value)} placeholder="Notice it without judging yourself." /></label>
        <label>What will I change next week?<textarea value={changeNext} maxLength={4000} onChange={(event) => setChangeNext(event.target.value)} placeholder="Choose one practical adjustment." /></label>
      </div>
      <button className="auth-submit review-next" type="button" onClick={() => setStep(3)}>Choose next week’s priorities</button>
    </div>}
    {step === 3 && <div className="review-step-content">
      <p className="overline">STEP 3 · SEED THE PLANNER</p><h2 id="review-step-title">Choose up to three per area</h2><p className="muted-copy">Each priority becomes an open task. A due date is optional.</p>
      <div className="review-priority-groups">{areas.map((area) => {
        const areaItems = items.map((item, index) => ({ item, index })).filter(({ item }) => item.lifeAreaId === area.id);
        return <section className="review-priority-area" key={area.id} style={{ "--area-color": area.color } as React.CSSProperties}>
          <div className="review-priority-heading"><h3><span className="habit-area-dot" />{area.name}</h3><span>{areaItems.length}/3</span></div>
          {areaItems.map(({ item, index }) => <div className="review-priority-row" key={`${area.id}-${item.sortOrder}`}>
            <label htmlFor={`priority-${area.id}-${index}`}>Priority {item.sortOrder}<input id={`priority-${area.id}-${index}`} value={item.title} maxLength={200} placeholder="Write one action" onChange={(event) => updatePriority(index, "title", event.target.value)} /></label>
            <label htmlFor={`priority-date-${area.id}-${index}`}>Due date<input id={`priority-date-${area.id}-${index}`} type="date" value={item.dueDate ?? ""} onChange={(event) => updatePriority(index, "dueDate", event.target.value)} /></label>
            <button type="button" className="text-button" aria-label={`Remove priority ${item.sortOrder} for ${area.name}`} onClick={() => removePriority(index)}>Remove</button>
          </div>)}
          {areaItems.length < 3 && <button className="secondary-button" type="button" onClick={() => addPriority(area.id)}>Add a priority</button>}
        </section>;
      })}</div>
      {error && <p className="form-error" role="alert">{error}</p>}{success && <p className="form-success" role="status">{success}</p>}
      <button className="auth-submit review-save" type="button" disabled={pending} onClick={submit}>{pending ? "Saving…" : review ? "Save review" : "Complete review"}</button>
      {success && <section className="review-saved-summary" aria-label="Review summary"><h3>Next week’s focus</h3><ul>{items.filter((item) => item.title.trim()).map((item) => <li key={`${item.lifeAreaId}-${item.sortOrder}`}><strong>{areas.find((area) => area.id === item.lifeAreaId)?.name ?? "Life area"}</strong><span>{item.title}</span></li>)}</ul></section>}
    </div>}
    {step > 1 && <button type="button" className="review-back" onClick={() => setStep(step - 1)}>Back</button>}
  </section>;
}
