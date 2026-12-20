import Link from "next/link";
import { ReviewWizard } from "@/features/review/components/review-wizard";
import { getReviewPageData } from "@/features/review/queries";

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
    {data.pastReviews.length > 0 && <section className="review-history-panel"><div className="section-heading"><div><p className="overline">LOOK BACK A LITTLE FURTHER</p><h2>Recent reviews</h2></div><span className="section-count">{data.pastReviews.length} saved</span></div>
      <ol className="review-history-list">{data.pastReviews.map((item) => {
        const ranked = item.stats_snapshot.map((row) => ({ area: areaById.get(row.life_area_id), effort: row.tasks_completed + row.habit_done })).filter((row) => row.area).sort((a, b) => b.effort - a.effort);
        return <li key={item.id}><Link href={`/app/review?week=${item.week_start}`}><strong>Week of {item.week_start}</strong><span>{ranked[0]?.area?.name ?? "No recorded effort"} strongest · {ranked.at(-1)?.area?.name ?? "—"} least active</span><small>{new Intl.DateTimeFormat("en", { month: "long", day: "numeric" }).format(new Date(`${item.completed_at.slice(0, 10)}T12:00:00Z`))} completed</small></Link></li>;
      })}</ol>
    </section>}
    {data.pastReviews.length === 0 && <section className="review-history-panel"><div className="section-heading"><div><p className="overline">LOOK BACK A LITTLE FURTHER</p><h2>Recent reviews</h2></div></div><div className="dashboard-empty">Your saved weekly reviews will appear here.</div></section>}
  </div>;
}
