import Link from "next/link";
import { GoalForm } from "@/features/goals/components/goal-form";
import { getGoals } from "@/features/goals/queries";

const periods = ["year", "quarter", "month", "week"] as const;
type GoalData = Awaited<ReturnType<typeof getGoals>>;

function Ring({ value, color }: { value: number; color: string }) {
  const progress = Math.max(0, Math.min(100, Number(value)));
  return <span className="progress-ring" style={{ "--progress": `${progress}%`, "--area-color": color } as React.CSSProperties} aria-label={`${Math.round(progress)} percent complete`}><span>{Math.round(progress)}%</span></span>;
}

function GoalGroups({ data }: { data: GoalData }) {
  if (!data.goals.length) return <section className="list-state"><h2>No goals yet</h2><p>Create a goal above to start turning your year into smaller actions.</p></section>;
  const progressByGoal = new Map(data.progress.map((item) => [item.goal_id, item.progress_percent ?? 0]));
  const areas = data.areas;
  return <div className="goal-groups">{areas.map((area) => {
    const goals = data.goals.filter((goal) => goal.life_area_id === area.id && goal.parent_goal_id === null);
    if (!goals.length) return null;
    return <section className="goal-area" key={area.id} style={{ "--area-color": area.color } as React.CSSProperties}>
      <div className="goal-area-heading"><span className="goal-area-mark" /><h2>{area.name}</h2><span>{goals.length} {goals.length === 1 ? "goal" : "goals"}</span></div>
      <div className="goal-card-grid">{goals.map((goal) => <Link className="goal-card" key={goal.id} href={`/app/goals/${goal.id}`}>
        <div><span className="goal-period">{goal.period_type}</span><Ring value={progressByGoal.get(goal.id) ?? 0} color={area.color} /></div>
        <h3>{goal.title}</h3><p>{goal.why || `Due ${goal.due_date}`}</p>
        <span className="goal-card-footer">{goal.status === "active" ? "View goal" : goal.status} <span aria-hidden="true">→</span></span>
      </Link>)}</div>
    </section>;
  })}</div>;
}

function NeglectedGoals({ data }: { data: GoalData }) {
  const neglectedIds = new Set(data.activity.filter((item) => item.neglected).map((item) => item.goal_id));
  const neglected = data.goals.filter((goal) => neglectedIds.has(goal.id));
  if (!neglected.length) return null;
  return <section className="neglected-panel" aria-labelledby="neglected-heading"><div><p className="overline">NEEDS ATTENTION</p><h2 id="neglected-heading">Neglected for 14+ days</h2><p>Choose a next action or adjust the goal.</p></div><ul>{neglected.map((goal) => <li key={goal.id}><Link href={`/app/goals/${goal.id}`}>{goal.title}<span>Open goal →</span></Link></li>)}</ul></section>;
}

export default async function GoalsPage({ searchParams }: PageProps<"/app/goals">) {
  const query = await searchParams;
  const activePeriod = periods.find((period) => period === query.period);
  let data: GoalData;
  try { data = await getGoals(); } catch {
    return <section className="list-state" role="alert"><h1>Goals unavailable</h1><p>We could not load your goals. Refresh to try again.</p></section>;
  }
  return <div className="page-wrap goals-page">
    <div className="page-heading"><div><p className="overline">BUILD YOUR YEAR</p><h1>Goals<span className="accent-period">.</span></h1><p className="page-subtitle">Give your ambitions a shape you can act on.</p></div><span className="page-chip">M2 · GOALS &amp; TASKS</span></div>
    <div className="goals-layout"><aside className="goal-create-panel"><p className="overline">START WITH WHY</p><h2>Create a goal</h2><p className="muted-copy">Set the direction. You can add milestones and actions next.</p><GoalForm areas={data.areas} parents={data.goals.map(({ id, title, period_type }) => ({ id, title, period_type }))} /></aside>
      <section className="goals-list"><div className="section-heading"><div><p className="overline">YOUR MAP</p><h2>Life areas</h2></div><form className="period-filter" action="/app/goals" method="get"><label htmlFor="period-filter">Show period</label><select id="period-filter" name="period" defaultValue={activePeriod ?? "all"}><option value="all">All periods</option>{periods.map((period) => <option key={period} value={period}>{period[0]?.toUpperCase()}{period.slice(1)}</option>)}</select><button className="secondary-button" type="submit">Apply filter</button></form></div><NeglectedGoals data={data} /><GoalGroups data={{ ...data, goals: activePeriod ? data.goals.filter((goal) => goal.period_type === activePeriod) : data.goals }} /></section>
    </div>
  </div>;
}
