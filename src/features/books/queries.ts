import { getCurrentWorkspace } from "@/features/identity/queries";
import { dateInTimezone } from "@/features/planning/date-logic";

export async function getBooksPageData() {
  const {client,workspace} = await getCurrentWorkspace();
  const [bookResult,areaResult,goalResult] = await Promise.all([
    client.from("book_progress").select("*").eq("workspace_id",workspace.id).order("title"),
    client.from("life_areas").select("id,name,color,is_private").eq("workspace_id",workspace.id).order("sort_order"),
    client.from("goals").select("id,title,life_area_id,status,metric_type").eq("workspace_id",workspace.id).order("title"),
  ]);
  if (bookResult.error || areaResult.error || goalResult.error) throw new Error("Books could not be loaded.");
  const areas = areaResult.data ?? [];
  const areaById = new Map(areas.map((area) => [area.id,area]));
  const goalById = new Map((goalResult.data ?? []).map((goal) => [goal.id,goal]));
  const books = (bookResult.data ?? []).flatMap((book) => {
    if (!book.book_id || !book.title || !book.status || !book.life_area_id) return [];
    return [{...book,id:book.book_id,area:areaById.get(book.life_area_id) ?? null,
      goal:book.goal_id ? goalById.get(book.goal_id) ?? null : null}];
  });
  return {workspace,books,areas,goals:goalResult.data ?? [],today:dateInTimezone(new Date(),workspace.timezone)};
}

export async function getBookDetailData(bookId: string) {
  const {client,workspace} = await getCurrentWorkspace();
  const {data:book,error:bookError} = await client.from("books").select("*")
    .eq("workspace_id",workspace.id).eq("id",bookId).maybeSingle();
  if (bookError) throw new Error("Book details could not be loaded.");
  if (!book) return null;
  const [progressResult,sessionResult,noteResult,areaResult,goalResult] = await Promise.all([
    client.from("book_progress").select("*").eq("workspace_id",workspace.id).eq("book_id",bookId).maybeSingle(),
    client.from("reading_sessions").select("id,read_on,page_from,page_to,minutes,created_at")
      .eq("workspace_id",workspace.id).eq("book_id",bookId).order("read_on",{ascending:false}).order("created_at",{ascending:false}),
    client.from("book_notes").select("id,kind,body,page,created_at")
      .eq("workspace_id",workspace.id).eq("book_id",bookId).order("created_at",{ascending:false}),
    client.from("life_areas").select("id,name,color,is_private").eq("workspace_id",workspace.id).order("sort_order"),
    client.from("goals").select("id,title,life_area_id,status,metric_type").eq("workspace_id",workspace.id).order("title"),
  ]);
  if (progressResult.error || sessionResult.error || noteResult.error || areaResult.error || goalResult.error) {
    throw new Error("Book details could not be loaded.");
  }
  return {
    book,progress:progressResult.data,sessions:sessionResult.data ?? [],notes:noteResult.data ?? [],
    areas:areaResult.data ?? [],goals:goalResult.data ?? [],today:dateInTimezone(new Date(),workspace.timezone),timezone:workspace.timezone,
  };
}

export async function getQuickAddBooksData() {
  const {client,workspace} = await getCurrentWorkspace();
  const [{data:books,error:bookError},{data:areas,error:areaError}] = await Promise.all([
    client.from("book_progress").select("book_id,title,life_area_id,total_pages,current_page")
      .eq("workspace_id",workspace.id).eq("status","reading").order("title"),
    client.from("life_areas").select("id,is_private").eq("workspace_id",workspace.id),
  ]);
  if (bookError || areaError) throw new Error("Reading quick add could not be loaded.");
  const areaPrivacy = new Map((areas ?? []).map((area) => [area.id,area.is_private]));
  const publicBooks = (books ?? []).filter((book) => book.book_id && book.title && !areaPrivacy.get(book.life_area_id ?? ""))
    .map((book) => ({id:book.book_id as string,title:book.title as string,currentPage:book.current_page ?? 0,totalPages:book.total_pages ?? 0}));
  const privateCount = (books ?? []).filter((book) => areaPrivacy.get(book.life_area_id ?? "") === true).length;
  return {publicBooks,privateCount,today:dateInTimezone(new Date(),workspace.timezone)};
}

export async function getDashboardReadingData() {
  const {client,workspace} = await getCurrentWorkspace();
  const [{data:books,error:bookError},{data:areas,error:areaError}] = await Promise.all([
    client.from("book_progress").select("book_id,title,status,life_area_id,pages_last_7_days,started_on")
      .eq("workspace_id",workspace.id).eq("status","reading").order("started_on",{ascending:true,nullsFirst:true}),
    client.from("life_areas").select("id,is_private").eq("workspace_id",workspace.id),
  ]);
  if (bookError || areaError) throw new Error("Reading overview could not be loaded.");
  const areaPrivacy = new Map((areas ?? []).map((area) => [area.id,area.is_private]));
  const privateCount = (books ?? []).filter((book) => areaPrivacy.get(book.life_area_id ?? "") === true).length;
  const publicBooks = (books ?? []).filter((book) => !!book.book_id && !!book.title && !areaPrivacy.get(book.life_area_id ?? ""));
  const current = publicBooks[0];
  return {
    currentBook:current ? {id:current.book_id as string,title:current.title as string,pagesThisWeek:current.pages_last_7_days ?? 0} : null,
    privateCount,
  };
}
