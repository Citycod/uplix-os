import Link from "next/link";
import { BookMetadataForm } from "@/features/books/components/book-forms";
import { getBooksPageData } from "@/features/books/queries";

const shelves = [
  {status:"reading",title:"Reading now"},
  {status:"want",title:"Want to read"},
  {status:"finished",title:"Finished"},
  {status:"dropped",title:"Set aside"},
] as const;

const notices: Record<string,string> = {
  "book-saved":"Book details saved.",
  "invalid-book":"Check the book details and try again.",
  "invalid-book-links":"Choose a life area and goal from your workspace.",
  "book-save-failed":"The book could not be saved. Refresh and try again.",
};

type Search = Record<string,string | string[] | undefined>;
function first(value:string | string[] | undefined):string | undefined { return Array.isArray(value) ? value[0] : value; }

export default async function BooksPage({searchParams}:PageProps<"/app/books">) {
  const params = await searchParams as Search;
  let data:Awaited<ReturnType<typeof getBooksPageData>>;
  try { data = await getBooksPageData(); } catch {
    return <section className="list-state" role="alert"><h1>Books unavailable</h1><p>Your reading shelf could not be loaded. Refresh to try again.</p></section>;
  }
  const noticeKey = first(params.notice);
  const notice = noticeKey ? notices[noticeKey] : undefined;
  return <div className="page-wrap books-page">
    <div className="page-heading"><div><p className="overline">READ WITH INTENTION</p><h1>Books<span className="accent-period">.</span></h1><p className="page-subtitle">Track your pages and keep what you want to carry forward.</p></div><a className="secondary-button" href="#add-book">Add a book</a></div>
    {notice && <p className="books-notice" role="status">{notice}</p>}
    <section className="books-shelf-section" aria-labelledby="books-shelf-heading">
      <div className="section-heading"><div><p className="overline">YOUR SHELF</p><h2 id="books-shelf-heading">Reading shelf</h2></div><span className="section-count">{data.books.length} {data.books.length === 1 ? "book" : "books"}</span></div>
      {!data.books.length && <div className="books-empty"><h3>Your shelf starts here</h3><p>Add a book, then log a few pages when you read.</p><a className="secondary-button" href="#add-book">Add your first book</a></div>}
      {shelves.map((shelf) => {
        const books = data.books.filter((book) => book.status === shelf.status);
        if (!books.length) return null;
        return <section className="books-status-shelf" key={shelf.status} aria-labelledby={`shelf-${shelf.status}`}>
          <h3 id={`shelf-${shelf.status}`}>{shelf.title}<span>{books.length}</span></h3>
          <div className="books-grid">{books.map((book) => {
            const area = book.area;
            const percent = Math.max(0,Math.min(100,Number(book.percent ?? 0)));
            return <article className="book-card" key={book.id} style={{"--book-area-color":area?.color ?? "var(--accent)"} as React.CSSProperties}>
              <div className="book-card-heading"><span className="book-area-label">{area?.name ?? "Life area"}{area?.is_private ? " · Private" : ""}</span><span className={`book-status-pill status-${book.status}`}>{book.status === "want" ? "Want to read" : book.status}</span></div>
              <Link className="book-card-title" href={`/app/books/${book.id}`}><h4>{book.title}</h4></Link>
              {book.author && <p className="book-card-author">{book.author}</p>}
              <div className="book-progress-meta"><span>{book.current_page ?? 0} of {book.total_pages ?? 0} pages</span><span>{percent.toFixed(0)}%</span></div>
              <div className="book-progress-track" role="progressbar" aria-label={`${book.title} reading progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{width:`${percent}%`}} /></div>
              {book.goal && <p className="book-goal-label">Goal · {book.goal.title}</p>}
              {book.status === "finished" && book.rating !== null && <p className="book-rating">Your rating · {book.rating} / 5</p>}
            </article>;
          })}</div>
        </section>;
      })}
    </section>
    <section className="books-panel" id="add-book" aria-labelledby="add-book-heading">
      <div className="section-heading"><div><p className="overline">START WITH A TITLE</p><h2 id="add-book-heading">Add a book</h2></div></div>
      <p className="muted-copy">Enter the details by hand. You can link the book to a life area and goal.</p>
      {data.areas.length ? <BookMetadataForm areas={data.areas} goals={data.goals} /> : <p className="books-empty-copy">Add a life area in Settings before creating a book.</p>}
    </section>
  </div>;
}
