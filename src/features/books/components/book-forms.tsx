import {
  addBookNoteFromForm,
  createBookFromForm,
  logReadingSessionFromForm,
  setBookStatusFromForm,
  updateBookFromForm,
} from "../actions";

type AreaOption = {id:string;name:string;is_private:boolean};
type GoalOption = {id:string;title:string;status:string;metric_type:string};
type BookRecord = {
  id:string;title:string;author:string | null;isbn:string | null;total_pages:number;cover_url:string | null;
  life_area_id:string;goal_id:string | null;status:string;finished_on:string | null;rating:number | null;verdict:string | null;
};

export function BookMetadataForm({book,areas,goals}: {book?:BookRecord;areas:AreaOption[];goals:GoalOption[]}) {
  const action = book ? updateBookFromForm : createBookFromForm;
  return <form className="books-form" action={action}>
    {book && <input type="hidden" name="bookId" value={book.id} />}
    <div className="field"><label htmlFor={`book-title-${book?.id ?? "new"}`}>Title</label><input id={`book-title-${book?.id ?? "new"}`} name="title" defaultValue={book?.title} maxLength={240} required /></div>
    <div className="books-form-grid">
      <div className="field"><label htmlFor={`book-author-${book?.id ?? "new"}`}>Author <span className="field-hint">Optional</span></label><input id={`book-author-${book?.id ?? "new"}`} name="author" defaultValue={book?.author ?? ""} maxLength={180} /></div>
      <div className="field"><label htmlFor={`book-pages-${book?.id ?? "new"}`}>Total pages</label><input id={`book-pages-${book?.id ?? "new"}`} name="totalPages" type="number" min="1" max="1000000" defaultValue={book?.total_pages} required /></div>
      <div className="field"><label htmlFor={`book-isbn-${book?.id ?? "new"}`}>ISBN <span className="field-hint">Optional</span></label><input id={`book-isbn-${book?.id ?? "new"}`} name="isbn" defaultValue={book?.isbn ?? ""} maxLength={32} /></div>
      <div className="field"><label htmlFor={`book-cover-${book?.id ?? "new"}`}>Cover URL <span className="field-hint">Optional</span></label><input id={`book-cover-${book?.id ?? "new"}`} name="coverUrl" type="url" defaultValue={book?.cover_url ?? ""} maxLength={2048} /></div>
    </div>
    <div className="books-form-grid">
      <div className="field"><label htmlFor={`book-area-${book?.id ?? "new"}`}>Life area</label><select id={`book-area-${book?.id ?? "new"}`} name="lifeAreaId" defaultValue={book?.life_area_id ?? areas[0]?.id} required>{areas.map((area) => <option value={area.id} key={area.id}>{area.name}{area.is_private ? " · Private" : ""}</option>)}</select></div>
      <div className="field"><label htmlFor={`book-goal-${book?.id ?? "new"}`}>Linked goal <span className="field-hint">Optional</span></label><select id={`book-goal-${book?.id ?? "new"}`} name="goalId" defaultValue={book?.goal_id ?? ""}><option value="">No linked goal</option>{goals.map((goal) => <option value={goal.id} key={goal.id}>{goal.title} · {goal.status}</option>)}</select></div>
    </div>
    <button className="secondary-button" type="submit">{book ? "Save book details" : "Add book"}</button>
  </form>;
}

export function ReadingSessionForm({bookId,today,currentPage=0}: {bookId:string;today:string;currentPage?:number}) {
  return <form className="books-form" action={logReadingSessionFromForm}>
    <input type="hidden" name="bookId" value={bookId} />
    <div className="books-form-grid">
      <div className="field"><label htmlFor={`read-from-${bookId}`}>From page</label><input id={`read-from-${bookId}`} name="pageFrom" type="number" min="0" defaultValue={currentPage} required /></div>
      <div className="field"><label htmlFor={`read-to-${bookId}`}>To page</label><input id={`read-to-${bookId}`} name="pageTo" type="number" min="0" defaultValue={currentPage || ""} required /></div>
      <div className="field"><label htmlFor={`read-date-${bookId}`}>Date</label><input id={`read-date-${bookId}`} name="readOn" type="date" defaultValue={today} required /></div>
      <div className="field"><label htmlFor={`read-minutes-${bookId}`}>Minutes <span className="field-hint">Optional</span></label><input id={`read-minutes-${bookId}`} name="minutes" type="number" min="1" max="1440" /></div>
    </div>
    <button className="secondary-button" type="submit">Log reading</button>
  </form>;
}

export function BookNoteForm({bookId}: {bookId:string}) {
  return <form className="books-form" action={addBookNoteFromForm}>
    <input type="hidden" name="bookId" value={bookId} />
    <div className="books-form-grid">
      <div className="field"><label htmlFor={`note-kind-${bookId}`}>Note type</label><select id={`note-kind-${bookId}`} name="kind"><option value="highlight">Highlight</option><option value="takeaway">Takeaway</option><option value="action">Action</option></select></div>
      <div className="field"><label htmlFor={`note-page-${bookId}`}>Page <span className="field-hint">Optional</span></label><input id={`note-page-${bookId}`} name="page" type="number" min="1" /></div>
    </div>
    <div className="field"><label htmlFor={`note-body-${bookId}`}>Your note</label><textarea id={`note-body-${bookId}`} name="body" rows={3} maxLength={4000} required /></div>
    <button className="secondary-button" type="submit">Save note</button>
  </form>;
}

export function BookStatusForm({book,today}: {book:BookRecord;today:string}) {
  if (book.status === "finished") {
    return <form className="books-form" action={setBookStatusFromForm}>
      <input type="hidden" name="bookId" value={book.id} /><input type="hidden" name="status" value="reading" />
      <button className="secondary-button" type="submit">Reopen book</button>
    </form>;
  }
  return <form className="books-form" action={setBookStatusFromForm}>
    <input type="hidden" name="bookId" value={book.id} />
    <div className="field"><label htmlFor={`book-status-${book.id}`}>Reading status</label><select id={`book-status-${book.id}`} name="status" defaultValue={book.status}><option value="want">Want to read</option><option value="reading">Reading</option><option value="dropped">Dropped</option><option value="finished">Finished</option></select></div>
    <fieldset className="books-finish-fields"><legend>Finish details <span className="field-hint">Required when marking finished</span></legend>
      <div className="books-form-grid"><div className="field"><label htmlFor={`book-rating-${book.id}`}>Rating</label><select id={`book-rating-${book.id}`} name="rating" defaultValue={book.rating ?? ""}><option value="">Choose rating</option>{[1,2,3,4,5].map((rating) => <option value={rating} key={rating}>{rating} / 5</option>)}</select></div><div className="field"><label htmlFor={`book-finished-date-${book.id}`}>Finished on</label><input id={`book-finished-date-${book.id}`} name="finishedOn" type="date" defaultValue={book.finished_on ?? today} /></div></div>
      <div className="field"><label htmlFor={`book-verdict-${book.id}`}>One-line verdict</label><input id={`book-verdict-${book.id}`} name="verdict" maxLength={500} defaultValue={book.verdict ?? ""} /></div>
      <div className="field"><label htmlFor={`book-takeaway-${book.id}`}>Takeaway in your own words</label><textarea id={`book-takeaway-${book.id}`} name="takeaway" rows={3} maxLength={4000} /></div>
    </fieldset>
    <button className="secondary-button" type="submit">Save reading status</button>
  </form>;
}
