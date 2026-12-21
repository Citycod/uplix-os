import { HabitForm, RestoreHabitButton } from "@/features/habits/components/habit-form";
import { getHabitsPageData } from "@/features/habits/queries";

export default async function HabitsPage() {
  let data: Awaited<ReturnType<typeof getHabitsPageData>>;
  try { data = await getHabitsPageData(); } catch {
    return <section className="list-state" role="alert"><h1>Habits unavailable</h1><p>Your habits could not be loaded. Refresh to try again.</p></section>;
  }
  const activeHabits = data.habits.filter((habit) => habit.active);
  const archivedHabits = data.habits.filter((habit) => !habit.active);
  return <div className="page-wrap habits-page">
    <div className="page-heading"><div><p className="overline">SMALL PROMISES, KEPT</p><h1>Habits<span className="accent-period">.</span></h1><p className="page-subtitle">Show up often enough for consistency to become visible.</p></div><span className="page-chip">{data.today}</span></div>
    <div className="habits-layout"><aside className="habit-create-panel"><p className="overline">MAKE IT REPEATABLE</p><h2>New habit</h2><p className="muted-copy">Choose a life area and a rhythm you can keep.</p><HabitForm areas={data.areas} /></aside>
      <section className="habit-list-panel"><div className="section-heading"><div><p className="overline">YOUR PRACTICE</p><h2>Active habits</h2></div><span className="section-count">{activeHabits.length} active</span></div>
        {activeHabits.length ? <div className="habit-card-list">{activeHabits.map((habit) => {
          const input = {
            name: habit.name, lifeAreaId: habit.life_area_id, scheduleType: habit.schedule_type as "daily" | "weekdays" | "times_per_week",
            weekdays: habit.weekdays ?? [], targetPerWeek: habit.target_per_week ?? undefined, isPrivate: habit.is_private,
          };
          const schedule = habit.schedule_type === "daily" ? "Every day" : habit.schedule_type === "weekdays"
            ? (habit.weekdays ?? []).map((day) => ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][day]).join(" · ")
            : `${habit.target_per_week} times per week`;
          return <article className="habit-card" key={habit.id} style={{ "--area-color": habit.area?.color ?? "var(--accent)" } as React.CSSProperties}>
            <div className="habit-card-heading"><div><span className="habit-area-dot" />{habit.area?.name ?? "Life area"}{habit.is_private && <span className="habit-private-badge">Private</span>}</div><span className="habit-streak-pill">🔥 {habit.streak.current_streak} day streak</span></div>
            <h3>{habit.name}</h3><p className="habit-schedule-copy">{schedule} <span>·</span> this week {habit.streak.week_done}/{habit.streak.week_target}</p>
            <div className="habit-heatmap-wrap"><p>Last 12 weeks <span>Longest: {habit.streak.longest_streak}</span></p><div className="habit-heatmap" role="img" aria-label={`${habit.name}, twelve week check-in history`}>{data.heatmapDates.map((day) => {
              const value = data.heatmap.get(`${habit.id}:${day}`);
              return <span className={value === true ? "heatmap-cell is-done" : value === false ? "heatmap-cell is-missed" : "heatmap-cell"} key={day} aria-label={`${day}: ${value === true ? "done" : value === false ? "missed" : "no check-in"}`} title={`${day}: ${value === true ? "done" : value === false ? "missed" : "no check-in"}`} />;
            })}</div></div>
            <details className="habit-edit"><summary>Edit habit</summary><HabitForm areas={data.areas} habit={{ id: habit.id, active: habit.active, ...input }} /></details>
          </article>;
        })}</div> : <div className="list-state"><h2>No habits yet</h2><p>Add one small practice to make consistency visible.</p></div>}
        {archivedHabits.length > 0 && <details className="archived-habits"><summary>Archived habits ({archivedHabits.length})</summary><ul>{archivedHabits.map((habit) => <li key={habit.id}>{habit.name} <span>History kept · {habit.streak.longest_streak} longest streak</span><RestoreHabitButton habitId={habit.id} habitName={habit.name} /></li>)}</ul></details>}
      </section>
    </div>
  </div>;
}
