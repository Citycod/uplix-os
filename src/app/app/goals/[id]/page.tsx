import Link from "next/link";
import { notFound } from "next/navigation";
import { GoalForm } from "@/features/goals/components/goal-form";
import { MilestoneForm, MilestoneStatusButton } from "@/features/goals/components/milestone-form";
import { CompleteTaskButton, EditTaskForm, TaskForm } from "@/features/goals/components/task-form";
import { getGoals, getGoalDetail } from "@/features/goals/queries";
import { AddTaskAsWinButton } from "@/features/habits/components/win-form";

export default async function GoalDetailPage({ params }: PageProps<"/app/goals/[id]">) {
  const { id } = await params;
  let detail: Awaited<ReturnType<typeof getGoalDetail>>;
  let all: Awaited<ReturnType<typeof getGoals>>;
  try { [detail, all] = await Promise.all([getGoalDetail(id), getGoals()]); } catch {
    return <section className="list-state" role="alert"><h1>Goal unavailable</h1><p>We could not load this goal. Refresh to try again.</p><Link href="/app/goals">Back to goals</Link></section>;
  }
  if (!detail.goal) notFound();
  const goal = detail.goal;
  const area = all.areas.find((item) => item.id === goal.life_area_id);
  const percent = Math.round(Number(detail.progress?.progress_percent ?? 0));
  const tasks = detail.links.flatMap((link) => link.tasks ? [link.tasks] : []);
  return <div className="page-wrap goal-detail" style={{ "--area-color": area?.color ?? "var(--accent)" } as React.CSSProperties}>
    <Link className="back-link" href="/app/goals">← All goals</Link>
    <div className="page-heading"><div><p className="overline">{area?.name ?? "GOAL"} · {goal.period_type.toUpperCase()}</p><h1>{goal.title}<span className="accent-period">.</span></h1><p className="page-subtitle">{goal.why || "Keep your actions connected to the reason this matters."}</p></div><span className="page-chip">{goal.status}</span></div>
    <section className="goal-progress-panel"><div><p className="overline">COMPUTED PROGRESS</p><strong>{percent}%</strong><span>{detail.progress?.item_count ?? 0} linked items</span></div><div className="progress-track"><span style={{ width: `${Math.max(0, Math.min(percent, 100))}%` }} /></div><p>From linked tasks and child goals; no manual progress entry.</p></section>
    <div className="goal-detail-grid">
      <section className="goal-detail-panel"><div className="section-heading"><div><p className="overline">BREAK IT DOWN</p><h2>Milestones</h2></div></div>
        {detail.milestones.length ? <ul className="milestone-list">{detail.milestones.map((milestone) => <li className={milestone.status === "completed" ? "task-done" : ""} key={milestone.id}><MilestoneStatusButton goalId={goal.id} milestoneId={milestone.id} completed={milestone.status === "completed"} /><div><strong>{milestone.title}</strong><small>{milestone.due_date ? `Due ${milestone.due_date}` : "No date set"}</small></div><span className="goal-period">{milestone.status}</span></li>)}</ul> : <div className="inline-empty"><h3>No milestones yet</h3><p>Add a quarter target or checkpoint for this goal.</p></div>}
        <MilestoneForm goalId={goal.id} />
      </section>
      <section className="goal-detail-panel"><div className="section-heading"><div><p className="overline">NESTED GOALS</p><h2>Hierarchy</h2></div></div>
        {detail.children.length ? <ul className="child-goal-list">{detail.children.map((child) => <li key={child.id}><Link href={`/app/goals/${child.id}`}><span>{child.title}</span><small>{child.period_type} · due {child.due_date}</small></Link></li>)}</ul> : <div className="inline-empty"><h3>No child goals</h3><p>Break this goal into a shorter period.</p></div>}
        <GoalForm areas={all.areas} parents={[{ id: goal.id, title: goal.title, period_type: goal.period_type }]} />
      </section>
      <section className="goal-detail-panel task-panel"><div className="section-heading"><div><p className="overline">ACTIONS</p><h2>Linked tasks</h2></div></div>
        {tasks.length ? <ul className="task-list">{tasks.map((task) => <li className={task.status === "completed" ? "task-done" : ""} key={task.id}><CompleteTaskButton taskId={task.id} completed={task.status === "completed"} /><div><strong>{task.title}</strong>{task.due_date && <small>Due {task.due_date}</small>}<EditTaskForm task={task} goals={all.goals.map(({ id: goalId, title }) => ({ id: goalId, title }))} initialGoalIds={detail.allLinks.filter((link) => link.task_id === task.id).map((link) => link.goal_id)} />{task.status === "completed" && <AddTaskAsWinButton taskId={task.id} />}</div><span className="goal-period">{task.priority}</span></li>)}</ul> : <div className="inline-empty"><h3>No linked tasks</h3><p>Add the next action that moves this goal forward.</p></div>}
        <TaskForm goals={all.goals.map(({ id: goalId, title }) => ({ id: goalId, title }))} initialGoalId={goal.id} />
      </section>
    </div>
  </div>;
}
