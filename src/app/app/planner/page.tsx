import Link from "next/link";
import { TaskRescheduleControl } from "@/features/planning/components/task-controls";
import { addCalendarDays, addCalendarMonths, isCalendarDate } from "@/features/planning/date-logic";
import { getPlannerBoard } from "@/features/planning/queries";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default async function PlannerPage({ searchParams }: PageProps<"/app/planner">) {
  const params = await searchParams;
  const view = params.view === "month" ? "month" : "week";
  const requestedDate = typeof params.date === "string" && isCalendarDate(params.date) ? params.date : null;
  let board: Awaited<ReturnType<typeof getPlannerBoard>>;
  try {
    board = await getPlannerBoard(view, requestedDate);
  } catch {
    return <section className="list-state" role="alert"><h1>Planner unavailable</h1><p>Your tasks could not be loaded. Refresh to try again.</p></section>;
  }
  const { timezone, today, selected, start, finish, days, tasks } = board;
  const previousDate = view === "week" ? addCalendarDays(selected, -7) : addCalendarMonths(selected, -1);
  const nextDate = view === "week" ? addCalendarDays(selected, 7) : addCalendarMonths(selected, 1);
  const label = view === "week"
    ? `${new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: timezone }).format(new Date(`${start}T12:00:00Z`))} — ${new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: timezone }).format(new Date(`${finish}T12:00:00Z`))}`
    : new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: timezone }).format(new Date(`${selected.slice(0, 7)}-01T12:00:00Z`));

  return <div className="page-wrap planner-page">
    <div className="page-heading"><div><p className="overline">MAKE SPACE FOR THE WORK</p><h1>Planner<span className="accent-period">.</span></h1><p className="page-subtitle">Move tasks to a day that gives them room.</p></div><span className="page-chip">{timezone}</span></div>
    <div className="planner-toolbar"><div className="planner-view-switch"><Link className={view === "week" ? "active" : ""} href={`/app/planner?view=week&date=${selected}`}>Week</Link><Link className={view === "month" ? "active" : ""} href={`/app/planner?view=month&date=${selected}`}>Month</Link></div><div className="planner-date-nav"><Link aria-label="Previous period" href={`/app/planner?view=${view}&date=${previousDate}`}>←</Link><strong>{label}</strong><Link aria-label="Next period" href={`/app/planner?view=${view}&date=${nextDate}`}>→</Link><Link className="planner-today-link" href={`/app/planner?view=${view}&date=${today}`}>Today</Link></div></div>
    {tasks.length === 0 ? <section className="list-state planner-empty"><h2>No tasks planned here</h2><p>Add an action and choose when you want to work on it.</p><Link href="/app/add">Add a task</Link></section> : null}
    {view === "week" ? <div className="planner-week-grid">{days.map((day, index) => {
      const dayTasks = tasks.filter((task) => task.due_date === day);
      return <section className={`planner-day${day === today ? " is-current-day" : ""}`} key={day}><div className="planner-day-heading"><span>{weekdays[index]}</span><strong>{day.slice(8)}</strong></div>{dayTasks.length ? <ul>{dayTasks.map((task) => <li key={task.id}><span className={`priority-dot priority-${task.priority}`} /><strong className={task.status === "completed" ? "task-struck" : ""}>{task.title}</strong><TaskRescheduleControl taskId={task.id} currentDate={task.due_date ?? day} /></li>)}</ul> : <p className="planner-no-task">No tasks</p>}</section>;
    })}</div> : <div className="planner-month-grid"><div className="month-weekday-labels">{weekdays.map((name) => <span key={name}>{name.slice(0, 3)}</span>)}</div>{days.map((day) => {
      const dayTasks = tasks.filter((task) => task.due_date === day);
      const inMonth = day.slice(0, 7) === selected.slice(0, 7);
      return <section className={`planner-month-day${inMonth ? "" : " outside-month"}${day === today ? " is-current-day" : ""}`} key={day}><strong>{Number(day.slice(8))}</strong>{dayTasks.slice(0, 3).map((task) => <details className="month-task" key={task.id}><summary>{task.title}</summary><TaskRescheduleControl taskId={task.id} currentDate={task.due_date ?? day} /></details>)}{dayTasks.length > 3 && <span className="more-task-count">+{dayTasks.length - 3} more</span>}</section>;
    })}</div>}
  </div>;
}
