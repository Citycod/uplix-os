import { ManualWinForm } from "@/features/habits/components/win-form";
import { getWinsPageData } from "@/features/habits/queries";

const sourceLabel: Record<string, string> = { manual: "Manual", task: "Completed task", goal: "Goal", habit: "Habit" };

export default async function WinsPage() {
  let data: Awaited<ReturnType<typeof getWinsPageData>>;
  try { data = await getWinsPageData(); } catch {
    return <section className="list-state" role="alert"><h1>Wins unavailable</h1><p>Your wins could not be loaded. Refresh to try again.</p></section>;
  }
  return <div className="page-wrap wins-page">
    <div className="page-heading"><div><p className="overline">EVIDENCE OF GROWTH</p><h1>Wins<span className="accent-period">.</span></h1><p className="page-subtitle">Remember what moved, even on the days that felt small.</p></div><span className="page-chip">{data.wins.length} recorded</span></div>
    <div className="wins-layout"><aside className="win-create-panel"><p className="overline">NOTICE THE PROGRESS</p><h2>Add a win</h2><p className="muted-copy">Capture something you’re glad you did.</p><ManualWinForm day={data.today} areas={data.areas} /></aside>
      <section className="wins-list-panel"><div className="section-heading"><div><p className="overline">LOOK BACK</p><h2>Your wins</h2></div></div>
        {data.wins.length ? <ol className="wins-list">{data.wins.map((win) => <li key={win.id}><span className="win-spark" aria-hidden="true">✦</span><div><strong>{win.title}</strong><p>{win.area && <span className="win-area-label" style={{ "--area-color": win.area.color } as React.CSSProperties}>{win.area.name}</span>}<span>{sourceLabel[win.source] ?? "Win"}</span></p></div><time dateTime={win.achieved_on}>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${win.achieved_on}T12:00:00Z`))}</time></li>)}</ol> : <div className="list-state"><h2>No wins recorded yet</h2><p>Add one manually or mark a completed task as a win.</p></div>}
      </section>
    </div>
  </div>;
}
