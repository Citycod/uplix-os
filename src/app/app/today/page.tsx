import Link from "next/link";
import { RolloverDecision, RolloverRunner, PinTaskButton, TaskDoneButton, TaskQuickAdd } from "@/features/planning/components/task-controls";
import { isoWeekNumber } from "@/features/planning/date-logic";
import { getTodayBoard } from "@/features/planning/queries";
import { DailyReflection } from "@/features/habits/components/daily-reflection";
import { HabitCheckButton } from "@/features/habits/components/habit-form";
import { AddTaskAsWinButton } from "@/features/habits/components/win-form";
import { getTodayHabitData, getTodayReflection } from "@/features/habits/queries";
import { FollowupActions } from "@/features/people/components/people-controls";
import { getTodayPeopleData } from "@/features/people/queries";
import { relativeContactDate } from "@/features/people/date-logic";
import { getWeeklyReviewPrompt } from "@/features/review/queries";

type TodayData = Awaited<ReturnType<typeof getTodayBoard>>;
type TodayTask = TodayData["tasks"][number];

function TaskLine({ task, day, showPin = false }: { task: TodayTask; day: string; showPin?: boolean }) {
  const carried = task.roll_count > 0 && task.due_date === day;
  return <li className={`today-task${task.status === "completed" ? " is-done" : ""}`}>
    <TaskDoneButton taskId={task.id} completed={task.status === "completed"} />
    <div className="today-task-copy"><strong>{task.title}</strong><div className="today-task-meta">
      {carried && <span className="carry-badge">Carried over Â· {task.roll_count}</span>}
      {task.goalTitles.map((goal) => <Link key={goal} href="/app/goals" className="task-goal-chip">{goal}</Link>)}
    </div></div>
    <span className={`priority-dot priority-${task.priority}`} aria-label={`${task.priority} priority`} />
    {showPin && task.status === "open" && <PinTaskButton taskId={task.id} day={day} pinned={task.is_top3_for === day} />}
    {task.status === "completed" && <AddTaskAsWinButton taskId={task.id} />}
  </li>;
}

export default async function TodayPage() {
  let data: TodayData;
  let habitData: Awaited<ReturnType<typeof getTodayHabitData>>;
  let reflection: Awaited<ReturnType<typeof getTodayReflection>>;
  let peopleData: Awaited<ReturnType<typeof getTodayPeopleData>>;
  let reviewPrompt: Awaited<ReturnType<typeof getWeeklyReviewPrompt>>;
  try { [data, habitData, reflection, peopleData, reviewPrompt] = await Promise.all([getTodayBoard(), getTodayHabitData(), getTodayReflection(), getTodayPeopleData(), getWeeklyReviewPrompt()]); } catch {
    return <section className="list-state" role="alert"><h1>Today is unavailable</h1><p>Your workspace data could not be loaded. Check your connection and retry.</p></section>;
  }
  const date = new Date(`${data.today}T12:00:00`);
  const greeting = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: data.timezone }).format(date);
  const needsDecision = data.tasks.filter((task) => task.status === "open" && !!task.due_date && task.due_date < data.today && task.roll_count >= 3);
  const decisionIds = new Set(needsDecision.map((task) => task.id));
  const topIds = new Set(data.topThree.map((task) => task.id));
  const otherTasks = data.tasks.filter((task) => !decisionIds.has(task.id) && !topIds.has(task.id));

  return <div className="page-wrap today-page">
    <RolloverRunner day={data.today} />
    <div className="today-heading"><div><p className="overline">YOUR DAILY LOOP</p><h1>Today<span className="accent-period">.</span></h1><p className="today-date">{greeting} <span>Â·</span> Week {isoWeekNumber(data.today)}</p></div><Link className="page-chip" href="/app/planner">OPEN PLANNER â†’</Link></div>
    <div className="today-layout">
      <main className="today-main">
        {reviewPrompt && <Link className="today-review-prompt" href={`/app/review?week=${reviewPrompt.week}`}><span><strong>Make time for last weekâ€™s review</strong><small>Take a few minutes to notice what moved and choose what comes next.</small></span><b aria-hidden="true">â†’</b></Link>}
        <section className="today-section top-three-section"><div className="today-section-heading"><div><p className="overline">THE ESSENTIALS</p><h2>Top 3</h2><p>Choose the three things that matter most today.</p></div><span className="top-count">{data.topThree.length}<i>/3</i></span></div>
          {data.topThree.length ? <ol className="today-task-list top-task-list">{data.topThree.map((task) => <TaskLine key={task.id} task={task} day={data.today} showPin />)}</ol> : <div className="today-empty"><span aria-hidden="true">01</span><div><strong>Choose todayâ€™s focus</strong><p>Pin up to three open tasks from your list.</p></div></div>}
        </section>
        {needsDecision.length > 0 && <section className="decision-stack" aria-label="Tasks waiting for a rollover decision"><p className="overline">DECISION NEEDED</p>{needsDecision.map((task) => <RolloverDecision key={task.id} taskId={task.id} title={task.title} day={data.today} />)}</section>}
        <section className="today-section task-section"><div className="today-section-heading"><div><p className="overline">MAKE IT HAPPEN</p><h2>Tasks for today</h2></div><span className="section-count">{otherTasks.length} tasks</span></div>
          {otherTasks.length ? <ul className="today-task-list">{otherTasks.map((task) => <TaskLine key={task.id} task={task} day={data.today} showPin />)}</ul> : <div className="today-empty"><span aria-hidden="true">âœ“</span><div><strong>Youâ€™re clear for now</strong><p>Add your next action or pick a task from Goals.</p></div><Link href="/app/goals">Browse goals</Link></div>}
        </section>
        <section className="today-section today-habits-section"><div className="today-section-heading"><div><p className="overline">KEEP YOUR PROMISES</p><h2>Habits today</h2><p>Small practices that make the bigger goals real.</p></div><Link className="today-section-link" href="/app/habits">Manage habits â†’</Link></div>
          {habitData.habits.length ? <ul className="today-habit-list">{habitData.habits.map((habit) => <li className={habit.done ? "habit-today-row is-done" : "habit-today-row"} key={habit.id}><HabitCheckButton habitId={habit.id} day={habitData.today} done={habit.done} /><div><strong>{habit.name}</strong><span>{habit.streak.current_streak} day streak Â· {habit.streak.week_done}/{habit.streak.week_target} this week</span></div>{habit.is_private && <span className="habit-private-badge">Private</span>}</li>)}</ul> : <div className="today-empty"><span aria-hidden="true">âœ³</span><div><strong>No habits due today</strong><p>Set up a practice or enjoy the space.</p></div><Link href="/app/habits">Add a habit</Link></div>}
        </section>
        <section className="today-section today-followups-section"><div className="today-section-heading"><div><p className="overline">STAY CONNECTED</p><h2>Follow-ups</h2><p>Make a little room for someone who matters.</p></div><Link className="today-section-link" href="/app/people">All people â†’</Link></div>
          {peopleData.people.length ? <ul className="today-followup-list">{peopleData.people.map((person) => <li className="today-followup-card" key={person.id}><div className="today-followup-copy"><Link href={`/app/people/${person.id}`}><strong>{person.name}</strong></Link><span>{person.relationship_tag} Â· last contact {relativeContactDate(person.last_contact_at, peopleData.today, peopleData.timezone)}</span></div><FollowupActions personId={person.id} /></li>)}</ul> : <div className="today-empty"><span aria-hidden="true">â™§</span><div><strong>No follow-ups due today</strong><p>Your next relationship check-in will show here.</p></div><Link href="/app/people">Open people</Link></div>}
          {peopleData.hasMore && <Link className="today-followups-more" href="/app/people">See all due follow-ups</Link>}
        </section>
        <DailyReflection day={reflection.today} entry={reflection.entry} availableByTime={reflection.availableByTime} />
      </main>
      <aside className="today-quick-add"><div><p className="overline">CLEAR YOUR HEAD</p><h2>Quick add</h2><p>Add the next action while itâ€™s fresh.</p></div><TaskQuickAdd day={data.today} goals={data.goalOptions} /><Link className="quick-add-more" href="/app/add">Open quick add <span aria-hidden="true">â†’</span></Link></aside>
    </div>
  </div>;
}
