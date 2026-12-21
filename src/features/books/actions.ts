"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/identity/queries";
import { dateInTimezone } from "@/features/planning/date-logic";
import { bookIdSchema, bookNoteSchema, bookSchema, bookStatusSchema, readingSessionSchema } from "./schemas";

function text(formData: FormData,name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function refreshBooks(bookId?: string) {
  revalidatePath("/app/books");
  revalidatePath("/app/add");
  revalidatePath("/app/dashboard");
  revalidatePath("/app/review");
  if (bookId) revalidatePath(`/app/books/${bookId}`);
}

function backToBooks(notice: string): never {
  redirect(`/app/books?notice=${encodeURIComponent(notice)}`);
}

function bookFormValue(formData: FormData) {
  return {
    title:text(formData,"title"),author:text(formData,"author"),isbn:text(formData,"isbn"),
    totalPages:Number(text(formData,"totalPages")),coverUrl:text(formData,"coverUrl"),
    lifeAreaId:text(formData,"lifeAreaId"),goalId:text(formData,"goalId"),
  };
}

async function validateBookLinks(lifeAreaId: string,goalId: string | null,workspaceId: string): Promise<boolean> {
  const {client} = await getCurrentWorkspace();
  const {data:area,error:areaError} = await client.from("life_areas").select("id").eq("workspace_id",workspaceId).eq("id",lifeAreaId).maybeSingle();
  if (areaError || !area) return false;
  if (!goalId) return true;
  const {data:goal,error:goalError} = await client.from("goals").select("id").eq("workspace_id",workspaceId).eq("id",goalId).maybeSingle();
  return !goalError && !!goal;
}

export async function createBookFromForm(formData: FormData): Promise<void> {
  const parsed = bookSchema.safeParse(bookFormValue(formData));
  if (!parsed.success) backToBooks("invalid-book");
  const {client,workspace} = await getCurrentWorkspace();
  if (!await validateBookLinks(parsed.data.lifeAreaId,parsed.data.goalId,workspace.id)) backToBooks("invalid-book-links");
  const {data,error} = await client.from("books").insert({
    workspace_id:workspace.id,title:parsed.data.title,author:parsed.data.author,isbn:parsed.data.isbn,
    total_pages:parsed.data.totalPages,cover_url:parsed.data.coverUrl,life_area_id:parsed.data.lifeAreaId,goal_id:parsed.data.goalId,
  }).select("id").single();
  if (error || !data) backToBooks("book-save-failed");
  refreshBooks(data.id);
  redirect(`/app/books/${data.id}?notice=book-saved`);
}

export async function updateBookFromForm(formData: FormData): Promise<void> {
  const bookId = text(formData,"bookId");
  const parsed = bookSchema.extend({bookId:bookIdSchema.shape.bookId}).safeParse({...bookFormValue(formData),bookId});
  if (!parsed.success) redirect(`/app/books/${encodeURIComponent(bookId)}?notice=invalid-book`);
  const {client,workspace} = await getCurrentWorkspace();
  if (!await validateBookLinks(parsed.data.lifeAreaId,parsed.data.goalId,workspace.id)) redirect(`/app/books/${bookId}?notice=invalid-book-links`);
  const {error} = await client.from("books").update({
    title:parsed.data.title,author:parsed.data.author,isbn:parsed.data.isbn,total_pages:parsed.data.totalPages,
    cover_url:parsed.data.coverUrl,life_area_id:parsed.data.lifeAreaId,goal_id:parsed.data.goalId,
  }).eq("workspace_id",workspace.id).eq("id",parsed.data.bookId);
  if (error) redirect(`/app/books/${bookId}?notice=book-save-failed`);
  refreshBooks(bookId);
  redirect(`/app/books/${bookId}?notice=book-saved`);
}

export async function logReadingSessionFromForm(formData: FormData): Promise<void> {
  const bookId = text(formData,"bookId");
  const rawMinutes = text(formData,"minutes");
  if (!text(formData,"pageFrom") || !text(formData,"pageTo")) redirect(`/app/books/${encodeURIComponent(bookId)}?notice=invalid-session`);
  const parsed = readingSessionSchema.safeParse({
    bookId,readOn:text(formData,"readOn"),pageFrom:Number(text(formData,"pageFrom")),pageTo:Number(text(formData,"pageTo")),
    minutes:rawMinutes ? Number(rawMinutes) : null,
  });
  if (!parsed.success) redirect(`/app/books/${encodeURIComponent(bookId)}?notice=invalid-session`);
  const {client,workspace} = await getCurrentWorkspace();
  const {error} = await client.from("reading_sessions").insert({
    workspace_id:workspace.id,book_id:parsed.data.bookId,read_on:parsed.data.readOn,
    page_from:parsed.data.pageFrom,page_to:parsed.data.pageTo,minutes:parsed.data.minutes,
  });
  if (error) redirect(`/app/books/${bookId}?notice=session-save-failed`);
  refreshBooks(bookId);
  redirect(`/app/books/${bookId}?notice=session-saved#reading-log`);
}

export async function addBookNoteFromForm(formData: FormData): Promise<void> {
  const bookId = text(formData,"bookId");
  const rawPage = text(formData,"page");
  const parsed = bookNoteSchema.safeParse({
    bookId,kind:text(formData,"kind"),body:text(formData,"body"),page:rawPage ? Number(rawPage) : null,
  });
  if (!parsed.success) redirect(`/app/books/${encodeURIComponent(bookId)}?notice=invalid-note`);
  const {client,workspace} = await getCurrentWorkspace();
  const {error} = await client.from("book_notes").insert({
    workspace_id:workspace.id,book_id:parsed.data.bookId,kind:parsed.data.kind,body:parsed.data.body,page:parsed.data.page,
  });
  if (error) redirect(`/app/books/${bookId}?notice=note-save-failed`);
  refreshBooks(bookId);
  redirect(`/app/books/${bookId}?notice=note-saved#book-notes`);
}

export async function setBookStatusFromForm(formData: FormData): Promise<void> {
  const bookId = text(formData,"bookId");
  const rawRating = text(formData,"rating");
  const parsed = bookStatusSchema.safeParse({
    bookId,status:text(formData,"status"),rating:rawRating ? Number(rawRating) : null,
    verdict:text(formData,"verdict"),takeaway:text(formData,"takeaway"),finishedOn:text(formData,"finishedOn"),
  });
  if (!parsed.success) redirect(`/app/books/${encodeURIComponent(bookId)}?notice=invalid-finish#book-status`);
  const {client,workspace} = await getCurrentWorkspace();
  const {error} = await client.rpc("set_book_status",{
    p_book_id:parsed.data.bookId,p_status:parsed.data.status,p_rating:parsed.data.rating,
    p_verdict:parsed.data.verdict || null,p_takeaway:parsed.data.takeaway || null,
    p_finished_on:parsed.data.finishedOn || dateInTimezone(new Date(),workspace.timezone),
  });
  if (error) redirect(`/app/books/${bookId}?notice=status-save-failed#book-status`);
  refreshBooks(bookId);
  redirect(`/app/books/${bookId}?notice=status-saved#book-status`);
}
