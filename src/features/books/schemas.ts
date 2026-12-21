import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).transform((value) => value || null);

export const bookSchema = z.object({
  title: z.string().trim().min(1,"Add a book title.").max(240),
  author: optionalText(180),
  isbn: optionalText(32),
  totalPages: z.number().int().min(1).max(1000000),
  coverUrl: optionalText(2048).refine((value) => value === null || /^https?:\/\//i.test(value),"Use a valid http or https cover URL."),
  lifeAreaId: z.uuid("Choose a life area."),
  goalId: z.union([z.literal(""),z.uuid()]).transform((value) => value || null),
});

export const readingSessionSchema = z.object({
  bookId: z.uuid(),
  readOn: z.iso.date(),
  pageFrom: z.number().int().min(0).max(1000000),
  pageTo: z.number().int().min(0).max(1000000),
  minutes: z.number().int().min(1).max(1440).nullable(),
}).superRefine((value,context) => {
  if (value.pageTo < value.pageFrom) {
    context.addIssue({code:"custom",path:["pageTo"],message:"The ending page must be the same as or later than the starting page."});
  }
});

export const bookNoteSchema = z.object({
  bookId: z.uuid(),
  kind: z.enum(["highlight","takeaway","action"]),
  body: z.string().trim().min(1,"Write a note.").max(4000),
  page: z.number().int().min(1).nullable(),
});

export const bookStatusSchema = z.object({
  bookId: z.uuid(),
  status: z.enum(["want","reading","finished","dropped"]),
  rating: z.number().int().min(1).max(5).nullable(),
  verdict: z.string().trim().max(500),
  takeaway: z.string().trim().max(4000),
  finishedOn: z.union([z.literal(""),z.iso.date()]),
}).superRefine((value,context) => {
  if (value.status === "finished") {
    if (value.rating === null) context.addIssue({code:"custom",path:["rating"],message:"Choose a rating before finishing."});
    if (!value.verdict) context.addIssue({code:"custom",path:["verdict"],message:"Add a one-line verdict before finishing."});
    if (!value.takeaway) context.addIssue({code:"custom",path:["takeaway"],message:"Add a takeaway before finishing."});
  }
});

export const bookIdSchema = z.object({bookId:z.uuid()});
export const bookStatuses = ["want","reading","finished","dropped"] as const;
export const bookNoteKinds = ["highlight","takeaway","action"] as const;

export type BookInput = z.infer<typeof bookSchema>;
export type ReadingSessionInput = z.infer<typeof readingSessionSchema>;
export type BookNoteInput = z.infer<typeof bookNoteSchema>;
