"use client";

import Link from "next/link";
import { useState } from "react";
import { logReadingSessionFromForm } from "../actions";

export function ReadingQuickAdd({books,privateCount,today}: {
  books: {id:string;title:string;currentPage:number;totalPages:number}[];
  privateCount:number;
  today:string;
}) {
  const [selectedId,setSelectedId] = useState(books[0]?.id ?? "");
  const [fromPage,setFromPage] = useState(String(books[0]?.currentPage ?? 0));
  if (!books.length) return <div className="books-quick-empty">
    {privateCount > 0
      ? <p>{privateCount} private {privateCount === 1 ? "book is" : "books are"} in progress. Open the Books screen to log reading privately.</p>
      : <p>Start a book before logging a reading session.</p>}
    <Link className="secondary-button" href="/app/books">Open Books</Link>
  </div>;
  return <form className="books-form" action={logReadingSessionFromForm}>
    <div className="field"><label htmlFor="quick-reading-book">Book</label><select id="quick-reading-book" name="bookId" value={selectedId} required onChange={(event) => {
      const selectedBook = books.find((book) => book.id === event.target.value);
      setSelectedId(event.target.value);
      setFromPage(String(selectedBook?.currentPage ?? 0));
    }}>{books.map((book) => <option value={book.id} key={book.id}>{book.title} · page {book.currentPage} of {book.totalPages}</option>)}</select></div>
    <div className="books-form-grid">
      <div className="field"><label htmlFor="quick-reading-from">From page</label><input id="quick-reading-from" name="pageFrom" type="number" min="0" value={fromPage} onChange={(event) => setFromPage(event.target.value)} required /></div>
      <div className="field"><label htmlFor="quick-reading-to">To page</label><input id="quick-reading-to" name="pageTo" type="number" min="0" required /></div>
      <div className="field"><label htmlFor="quick-reading-date">Date</label><input id="quick-reading-date" name="readOn" type="date" defaultValue={today} required /></div>
      <div className="field"><label htmlFor="quick-reading-minutes">Minutes <span className="field-hint">Optional</span></label><input id="quick-reading-minutes" name="minutes" type="number" min="1" max="1440" /></div>
    </div>
    <button className="secondary-button" type="submit">Log reading</button>
    {privateCount > 0 && <p className="muted-copy">You also have {privateCount} private book{privateCount === 1 ? "" : "s"} in progress. Log those from the Books screen.</p>}
  </form>;
}
