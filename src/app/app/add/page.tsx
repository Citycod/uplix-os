import Link from "next/link";
import { TaskQuickAdd } from "@/features/planning/components/task-controls";
import { getQuickAddData } from "@/features/planning/queries";

export default async function QuickAddPage() {
  let data: Awaited<ReturnType<typeof getQuickAddData>>;
  try {
    data = await getQuickAddData();
  } catch {
    return <section className="list-state" role="alert"><h1>Quick add unavailable</h1><p>Your workspace could not be loaded. Refresh to try again.</p></section>;
  }
  return <div className="page-wrap quick-add-page"><Link href="/app/today" className="back-link">← Back to Today</Link><div className="quick-add-hero"><p className="overline">CAPTURE THE NEXT THING</p><h1>Add<span className="accent-period">.</span></h1><p className="page-subtitle">Get it out of your head and onto a day.</p></div><section className="quick-add-panel"><div className="quick-add-heading"><span aria-hidden="true">+</span><div><h2>Task</h2><p>Create an action and link it to a goal.</p></div></div><TaskQuickAdd day={data.day} goals={data.goals} /></section><section className="quick-add-stubs" aria-label="More quick-add types"><h2>More ways to capture</h2><div><span>Habit check-in <small>Coming in M4</small></span><span>Expense <small>Coming in M7</small></span><span>Note <small>Coming later</small></span></div></section></div>;
}
