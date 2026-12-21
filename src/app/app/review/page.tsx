import Link from "next/link";
import { ReviewWizard } from "@/features/review/components/review-wizard";
import { getReviewPageData } from "@/features/review/queries";
import { formatMinor } from "@/lib/money";

export default async function ReviewPage({ searchParams }: PageProps<"/app/review">) {
  const params = await searchParams;
  const selectedWeek = Array.isArray(params.week) ? params.week[0] : params.week;
  let data: Awaited<ReturnType<typeof getReviewPageData>>;
  try { data = await getReviewPageData(selectedWeek); } catch {
    return <section className="list-state" role="alert"><h1>Review unavailable</h1><p>Your weekly review data could not be loaded. Refresh to try again.</p></section>;
  }
  const areaById = new Map(data.areas.map((area) => [area.id, area]));
  return <div className="page-wrap review-page">
    <div className="page-heading"><div><p className="overline">A QUIETER LOOK BACK</p><h1>Weekly review<span className="accent-period">.</span></h1><p className="page-subtitle">Notice what happened, then choose what deserves your attention.</p></div><span className="page-chip">WEEK OF {data.week}</span></div>
    <ReviewWizard week={data.week} areas={data.areas} stats={data.stats} review={data.review} priorities={data.priorities} />
    <section className="review-history-panel review-finance-panel"><div className="section-heading"><div><p className="overline">FINANCE AREA</p><h2>Money moved this week</h2></div><Link href="/app/finance">Open finance →</Link></div>
      <dl className="dashboard-money-stats"><div><dt>Income · {data.finance.transactions} transactions</dt><dd>{formatMinor(data.finance.incomeMinor,data.finance.currencyCode)}</dd></div><div><dt>Expenses</dt><dd>{formatMinor(data.finance.expenseMinor,data.finance.currencyCode)}</dd></div><div><dt>Net</dt><dd>{formatMinor(data.finance.netMinor,data.finance.currencyCode)}</dd></div></dl>
      <p className="muted-copy">Aggregate totals only. Notes and transaction details stay in Finance.</p>
    </section>
    <section className="review-history-panel review-reading-panel"><div className="section-heading"><div><p className="overline">READING AREA</p><h2>Takeaways this week</h2></div><Link href="/app/books">Open Books →</Link></div>
      {data.readingReflections.length ? <ul className="review-reading-list">{data.readingReflections.map((reflection) => {
        const area = reflection.area;
        if (!area) return null;
        const privateCount = reflection.private_takeaways_count ?? 0;
        return <li key={reflection.life_area_id} style={{"--area-color":area.color} as React.CSSProperties}>
          <strong>{area.name}</strong>
          <p>{area.is_private
            ? privateCount > 0 ? `${privateCount} private ${privateCount === 1 ? "takeaway" : "takeaways"} saved.` : "No private takeaways logged this week."
            : reflection.takeaway ?? "No takeaway logged this week."}</p>
        </li>;
      })}</ul> : <div className="dashboard-empty">No reading takeaways were logged this week.</div>}
      <p className="muted-copy">Private life areas show a count only. Note text stays on the Books screen.</p>
    </section>
    {data.pastReviews.length > 0 && <section className="review-history-panel"><div className="section-heading"><div><p className="overline">LOOK BACK A LITTLE FURTHER</p><h2>Recent reviews</h2></div><span className="section-count">{data.pastReviews.length} saved</span></div>
      <ol className="review-history-list">{data.pastReviews.map((item) => {
        const ranked = item.stats_snapshot.map((row) => ({ area: areaById.get(row.life_area_id), effort: row.tasks_completed + row.habit_done })).filter((row) => row.area).sort((a, b) => b.effort - a.effort);
        return <li key={item.id}><Link href={`/app/review?week=${item.week_start}`}><strong>Week of {item.week_start}</strong><span>{ranked[0]?.area?.name ?? "No recorded effort"} strongest · {ranked.at(-1)?.area?.name ?? "—"} least active</span><small>{new Intl.DateTimeFormat("en", { month: "long", day: "numeric" }).format(new Date(`${item.completed_at.slice(0, 10)}T12:00:00Z`))} completed</small></Link></li>;
      })}</ol>
    </section>}
    {data.pastReviews.length === 0 && <section className="review-history-panel"><div className="section-heading"><div><p className="overline">LOOK BACK A LITTLE FURTHER</p><h2>Recent reviews</h2></div></div><div className="dashboard-empty">Your saved weekly reviews will appear here.</div></section>}
  </div>;
}
