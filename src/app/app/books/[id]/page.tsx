import Link from "next/link";
import { notFound } from "next/navigation";
import { BookMetadataForm, BookNoteForm, BookStatusForm, ReadingSessionForm } from "@/features/books/components/book-forms";
import { getBookDetailData } from "@/features/books/queries";

const notices:Record<string,string> = {
  "book-saved":"Book details saved.",
  "invalid-book":"Check the book details and try again.",
  "invalid-book-links":"Choose a life area and goal from your workspace.",
  "book-save-failed":"The book could not be saved. Check that saved pages still fit the total page count.",
  "invalid-session":"Check the reading date and page range.",
  "session-save-failed":"Reading session could not be saved. Check that the ending page does not exceed the book length.",
  "session-saved":"Reading session logged.",
  "invalid-note":"Check the note and page number.",
  "note-save-failed":"Note could not be saved. Check that its page is within the book.",
  "note-saved":"Note saved.",
  "invalid-finish":"Finishing a book requires a rating, one-line verdict, and takeaway.",
  "status-save-failed":"Reading status could not be saved. Try again.",
  "status-saved":"Reading status updated.",
};

type Search = Record<string,string | string[] | undefined>;
function first(value:string | string[] | undefined):string | undefined { return Array.isArray(value) ? value[0] : value; }

export default async function BookDetailPage({params,searchParams}:PageProps<"/app/books/[id]">) {
  const {id} = await params;
  const query = await searchParams as Search;
  let data:Awaited<ReturnType<typeof getBookDetailData>>;
  try { data = await getBookDetailData(id); } catch {
    return <section className="list-state" role="alert"><h1>Book unavailable</h1><p>This book could not be loaded. Refresh to try again.</p></section>;
  }
  if (!data) notFound();
  const noticeKey = first(query.notice);
  const notice = noticeKey ? notices[noticeKey] : undefined;
  const area = data.areas.find((item) => item.id === data.book.life_area_id);
  const goal = data.goals.find((item) => item.id === data.book.goal_id);
  const percent = Math.max(0,Math.min(100,Number(data.progress?.percent ?? 0)));
  return <div className="page-wrap books-page book-detail-page">
    <Link href="/app/books" className="back-link">← Back to Books</Link>
    {notice && <p className="books-notice" role="status">{notice}</p>}
    <div className="page-heading"><div><p className="overline">{area?.name ?? "YOUR SHELF"}{area?.is_private ? " · PRIVATE" : ""}</p><h1>{data.book.title}<span className="accent-period">.</span></h1><p className="page-subtitle">{data.book.author ?? "Keep track of what you read and what stays with you."}</p></div><span className={`book-status-pill status-${data.book.status}`}>{data.book.status === "want" ? "Want to read" : data.book.status}</span></div>

    <section className="book-progress-panel" aria-labelledby="book-progress-heading">
      <div className="section-heading"><div><p className="overline">YOUR PROGRESS</p><h2 id="book-progress-heading">{data.progress?.current_page ?? 0} / {data.book.total_pages} pages</h2></div><strong>{percent.toFixed(0)}%</strong></div>
      <div className="book-progress-track book-progress-track-large" role="progressbar" aria-label={`${data.book.title} reading progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{width:`${percent}%`}} /></div>
      <dl className="book-progress-stats"><div><dt>Pages this week</dt><dd>{data.progress?.pages_last_7_days ?? 0}</dd></div><div><dt>Daily pace, last 30 days</dt><dd>{Number(data.progress?.pages_per_day_30d ?? 0).toFixed(1)} pages</dd></div><div><dt>Linked goal</dt><dd>{goal?.title ?? "None"}</dd></div></dl>
    </section>

    <div className="book-detail-grid">
      <section className="books-panel" id="reading-log"><div className="section-heading"><div><p className="overline">AFTER A SESSION</p><h2>Log reading</h2></div></div><ReadingSessionForm bookId={data.book.id} today={data.today} currentPage={data.progress?.current_page ?? 0} />
        <div className="book-history-heading"><h3>Reading sessions</h3><span>{data.sessions.length}</span></div>
        {data.sessions.length ? <ol className="book-session-list">{data.sessions.map((session) => <li key={session.id}><span><strong>{session.page_from}–{session.page_to}</strong> pages</span><time dateTime={session.read_on}>{session.read_on}</time><span>{session.page_to-session.page_from} pages read{session.minutes ? ` · ${session.minutes} min` : ""}</span></li>)}</ol> : <p className="books-empty-copy">No reading sessions yet. Log your first pages above.</p>}
      </section>
      <section className="books-panel" id="book-notes"><div className="section-heading"><div><p className="overline">KEEP WHAT MATTERS</p><h2>Notes</h2></div><span className="section-count">{data.notes.length}</span></div><BookNoteForm bookId={data.book.id} />
        {data.notes.length ? <ul className="book-note-list">{data.notes.map((note) => <li key={note.id}><div><span className={`book-note-kind note-${note.kind}`}>{note.kind.replace("_"," ")}</span>{note.page !== null && <span>Page {note.page}</span>}</div><p>{note.body}</p><time dateTime={note.created_at}>{new Date(note.created_at).toLocaleDateString("en-NG",{dateStyle:"medium",timeZone:data.timezone})}</time></li>)}</ul> : <p className="books-empty-copy">No notes yet. Save a highlight, takeaway, or action in your own words.</p>}
      </section>
    </div>

    <section className="books-panel book-status-panel" id="book-status"><div className="section-heading"><div><p className="overline">CLOSE THE LOOP</p><h2>Reading status</h2></div></div><BookStatusForm book={data.book} today={data.today} />
      {data.book.status === "finished" && data.book.verdict && <p className="book-finish-verdict"><strong>Your verdict:</strong> {data.book.verdict} · {data.book.rating} / 5</p>}
    </section>
    <details className="books-panel book-edit-panel"><summary>Edit book details</summary><BookMetadataForm book={data.book} areas={data.areas} goals={data.goals} /></details>
  </div>;
}
