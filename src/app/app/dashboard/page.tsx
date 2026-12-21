import Link from "next/link";
import { getDashboardData } from "@/features/review/queries";
import { formatMinor } from "@/lib/money";

export default async function DashboardPage() {
  let data: Awaited<ReturnType<typeof getDashboardData>>;
  try { data = await getDashboardData(); } catch {
    return <section className="list-state" role="alert"><h1>Dashboard unavailable</h1><p>Your workspace overview could not be loaded. Refresh to try again.</p></section>;
  }
  const totalEffort = data.areas.reduce((sum, area) => sum + area.effort, 0);
  return <div className="page-wrap dashboard-page">
    <div className="page-heading"><div><p className="overline">YOUR GROWTH, IN CONTEXT</p><h1>Dashboard<span className="accent-period">.</span></h1><p className="page-subtitle">Patterns to reflect on, with room to keep moving.</p></div><span className="page-chip">WEEK OF {data.week}</span></div>
    {data.reviewNeeded && <Link className="dashboard-review-prompt" href={`/app/review?week=${data.reviewWeek}`}><span><strong>Take a moment for last week</strong><small>A short review can help you choose what matters now.</small></span><b aria-hidden="true">→</b></Link>}
    <section className="dashboard-balance-panel"><div className="section-heading"><div><p className="overline">THIS WEEK</p><h2>Balance by area</h2></div><span className="muted-copy">A reflection prompt, not a grade.</span></div>
      {totalEffort > 0 ? <div className="balance-area-list">{data.areas.map((area) => <div className="balance-area-row" key={area.id} style={{ "--area-color": area.color } as React.CSSProperties}><div><strong>{area.name}</strong><span>{area.effort} effort{area.effort === 1 ? "" : "s"}</span></div><div className="balance-track" role="img" aria-label={`${area.name}: ${Number(area.balance).toFixed(0)} percent of tracked effort`}><span style={{ width: `${Math.max(0, Math.min(Number(area.balance), 100))}%` }} /></div><span className="balance-percent">{Number(area.balance).toFixed(0)}%</span></div>)}</div> : <div className="dashboard-empty">No completed tasks or habit check-ins this week yet. Start anywhere that feels useful.</div>}
    </section>
    <div className="dashboard-grid">
      <section className="dashboard-panel"><div className="section-heading"><div><p className="overline">GIVE THESE SOME AIR</p><h2>Neglected goals</h2></div><Link href="/app/goals">All goals →</Link></div>
        {data.neglectedGoals.length ? <ul className="dashboard-goal-list">{data.neglectedGoals.map((goal) => <li key={goal.id}><span className="habit-area-dot" style={{ "--area-color": goal.area?.color } as React.CSSProperties} /><div><strong>{goal.title}</strong><small>{goal.area?.name ?? "Life area"} · due {goal.due_date}</small></div><Link href={`/app/goals/${goal.id}`}>Open</Link></li>)}</ul> : <div className="dashboard-empty">No goals currently need a nudge.</div>}
      </section>
      <section className="dashboard-panel"><div className="section-heading"><div><p className="overline">REPEATED PRACTICE</p><h2>Habits</h2></div><Link href="/app/habits">All habits →</Link></div>
        <div className="habit-rate"><strong>{data.habitRate === null ? "—" : `${data.habitRate}%`}</strong><span>of this week’s habit targets</span></div>
        {data.habits.length ? <ul className="dashboard-habit-list">{data.habits.slice(0, 5).map((habit) => <li key={habit.id}><div><strong>{habit.name}</strong><small>{habit.streak.week_done}/{habit.streak.week_target} this week</small></div><span>{habit.streak.current_streak} day streak</span></li>)}</ul> : <div className="dashboard-empty">Add a habit when you are ready to start a practice.</div>}
      </section>
      <section className="dashboard-panel dashboard-social-panel"><div className="section-heading"><div><p className="overline">INVEST IN PEOPLE</p><h2>Social</h2></div><Link href="/app/people">Open people →</Link></div><dl className="social-stats"><div><dt>Contacted in rhythm</dt><dd>{data.peopleContactedInRhythm}</dd></div><div><dt>Overdue for a check-in</dt><dd>{data.peopleOverdue}</dd></div></dl><p className="muted-copy">Counts only. Private notes never enter review stats.</p></section><section className="dashboard-panel dashboard-goals-panel"><div className="section-heading"><div><p className="overline">LONGER ARCS</p><h2>Goal progress</h2></div><Link href="/app/goals">All goals →</Link></div>
        {data.goals.length ? <div className="goal-ring-list">{data.goals.map((goal) => { const percent = Math.max(0, Math.min(Number(goal.progress), 100)); return <Link className="goal-ring-item" key={goal.id} href={`/app/goals/${goal.id}`} style={{ "--ring-color": goal.area?.color ?? "var(--accent)", "--ring-progress": `${percent * 3.6}deg` } as React.CSSProperties}><span className="goal-progress-ring"><span>{Math.round(percent)}%</span></span><strong>{goal.title}</strong><small>{goal.area?.name ?? goal.period_type}</small></Link>; })}</div> : <div className="dashboard-empty">Create a goal to see its progress here.</div>}
      </section>
      <section className="dashboard-panel"><div className="section-heading"><div><p className="overline">REMEMBER THE GOOD</p><h2>Recent wins</h2></div><Link href="/app/wins">All wins →</Link></div>
        {data.wins.length ? <ul className="dashboard-win-list">{data.wins.map((win) => <li key={win.id}><span aria-hidden="true">✦</span><div><strong>{win.title}</strong><small>{win.area?.name ?? "Personal"} · {win.achieved_on}</small></div></li>)}</ul> : <div className="dashboard-empty">Your wins will appear here as you record them.</div>}
      </section>
      <section className="dashboard-panel dashboard-money-panel"><div className="section-heading"><div><p className="overline">MONTHLY FLOW</p><h2>Money this month</h2></div><Link href="/app/finance">Open finance →</Link></div>
        <dl className="dashboard-money-stats"><div><dt>Income</dt><dd>{formatMinor(data.money.incomeMinor,data.money.currencyCode)}</dd></div><div><dt>Spent</dt><dd>{formatMinor(data.money.expenseMinor,data.money.currencyCode)}</dd></div></dl>
        {data.money.savingsGoal ? <div className="dashboard-money-saving"><div><span>{data.money.savingsGoal.name}</span><strong>{formatMinor(data.money.savingsGoal.balanceMinor,data.money.savingsGoal.currencyCode)} / {formatMinor(data.money.savingsGoal.targetMinor,data.money.savingsGoal.currencyCode)}</strong></div><div className="finance-progress" role="progressbar" aria-label={`${data.money.savingsGoal.name} savings progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={data.money.savingsGoal.progressPercent}><span style={{width:`${data.money.savingsGoal.progressPercent}%`}} /></div></div> : <p className="dashboard-empty">Add a savings goal in Finance to see progress here.</p>}
      </section>
      <section className="dashboard-panel dashboard-reading-panel"><div className="section-heading"><div><p className="overline">READ WITH INTENTION</p><h2>Reading</h2></div><Link href="/app/books">Open Books →</Link></div>
        {data.reading.currentBook ? <div className="dashboard-reading-current"><strong>{data.reading.currentBook.title}</strong><span>{data.reading.currentBook.pagesThisWeek} pages read this week</span><Link href={`/app/books/${data.reading.currentBook.id}`}>Continue reading</Link></div> : <div className="dashboard-empty">No public book in progress right now.</div>}
        {data.reading.privateCount > 0 && <p className="dashboard-reading-private">{data.reading.privateCount} private {data.reading.privateCount === 1 ? "book" : "books"} in progress. Open Books to view them.</p>}
      </section>
    </div>
  </div>;
}
