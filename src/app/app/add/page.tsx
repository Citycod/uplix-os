import Link from "next/link";
import { PersonForm } from "@/features/people/components/person-form";
import { TaskQuickAdd } from "@/features/planning/components/task-controls";
import { getQuickAddData } from "@/features/planning/queries";
import { ReadingQuickAdd } from "@/features/books/components/reading-quick-add";
import { getQuickAddBooksData } from "@/features/books/queries";

export default async function QuickAddPage() {
  let data: Awaited<ReturnType<typeof getQuickAddData>>;
  let books: Awaited<ReturnType<typeof getQuickAddBooksData>>;
  try { [data,books] = await Promise.all([getQuickAddData(),getQuickAddBooksData()]); } catch {
    return <section className="list-state" role="alert"><h1>Quick add unavailable</h1><p>Your workspace could not be loaded. Refresh to try again.</p></section>;
  }
  return <div className="page-wrap quick-add-page">
    <Link href="/app/today" className="back-link">← Back to Today</Link>
    <div className="quick-add-hero"><p className="overline">CAPTURE THE NEXT THING</p><h1>Add<span className="accent-period">.</span></h1><p className="page-subtitle">Get it out of your head and onto a day.</p></div>
    <section className="quick-add-panel"><div className="quick-add-heading"><span aria-hidden="true">+</span><div><h2>Task</h2><p>Create an action and link it to a goal.</p></div></div><TaskQuickAdd day={data.day} goals={data.goals} /></section>
    <section className="quick-add-panel quick-add-person-panel"><div className="quick-add-heading"><span aria-hidden="true">♧</span><div><h2>Person</h2><p>Save a name and set a contact rhythm if it helps.</p></div></div><PersonForm /></section>
    <section className="quick-add-panel quick-add-reading-panel"><div className="quick-add-heading"><span aria-hidden="true">▤</span><div><h2>Log reading</h2><p>Record the pages you read in a session.</p></div></div><ReadingQuickAdd books={books.publicBooks} privateCount={books.privateCount} today={books.today} /></section>
    <section className="quick-add-stubs" aria-label="More ways to capture"><h2>More ways to capture</h2><div><Link href="/app/finance?kind=income#quick-add">Add income <small>Record money received</small></Link><Link href="/app/finance?kind=expense#quick-add">Add expense <small>Record money spent</small></Link><Link href="/app/finance?kind=transfer#quick-add">Transfer money <small>Move money between accounts</small></Link><Link href="/app/people#people-list">Log contact <small>Choose someone and log a check-in</small></Link><Link href="/app/habits">Create a habit <small>Set up a practice</small></Link><Link href="/app/wins">Log a win <small>Record a personal win</small></Link></div></section>
  </div>;
}
