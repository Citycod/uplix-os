import { describe, expect, it } from "vitest";
import { bookNoteSchema, bookSchema, bookStatusSchema, readingSessionSchema } from "./schemas";

describe("bookSchema",() => {
  it("accepts manual book details and normalizes blank optional fields",() => {
    const result = bookSchema.safeParse({
      title:"A useful book",author:"A Reader",isbn:"",totalPages:240,coverUrl:"",lifeAreaId:"11111111-1111-4111-8111-111111111111",goalId:"",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toMatchObject({author:"A Reader",isbn:null,coverUrl:null,goalId:null});
  });

  it("rejects an empty title and a non-positive page count",() => {
    expect(bookSchema.safeParse({title:" ",author:"",isbn:"",totalPages:0,coverUrl:"",lifeAreaId:"11111111-1111-4111-8111-111111111111",goalId:""}).success).toBe(false);
  });
});

describe("readingSessionSchema",() => {
  it("rejects a range that ends before it starts",() => {
    expect(readingSessionSchema.safeParse({bookId:"11111111-1111-4111-8111-111111111111",readOn:"2026-12-20",pageFrom:20,pageTo:10,minutes:null}).success).toBe(false);
  });

  it("accepts a valid range and optional duration",() => {
    expect(readingSessionSchema.safeParse({bookId:"11111111-1111-4111-8111-111111111111",readOn:"2026-12-20",pageFrom:10,pageTo:22,minutes:25}).success).toBe(true);
  });
});

describe("bookNoteSchema",() => {
  it("accepts manual highlights and rejects v2 AI summary writes",() => {
    const base = {bookId:"11111111-1111-4111-8111-111111111111",body:"A line to remember",page:18};
    expect(bookNoteSchema.safeParse({...base,kind:"highlight"}).success).toBe(true);
    expect(bookNoteSchema.safeParse({...base,kind:"ai_summary"}).success).toBe(false);
  });
});

describe("bookStatusSchema",() => {
  const base = {bookId:"11111111-1111-4111-8111-111111111111",rating:null,verdict:"",takeaway:"",finishedOn:""};

  it("requires a rating, verdict and takeaway before finishing",() => {
    expect(bookStatusSchema.safeParse({...base,status:"finished"}).success).toBe(false);
    expect(bookStatusSchema.safeParse({...base,status:"finished",rating:5,verdict:"Clear and practical",takeaway:"I will keep a short daily reading habit."}).success).toBe(true);
  });

  it("allows a book to move back to reading without finish details",() => {
    expect(bookStatusSchema.safeParse({...base,status:"reading"}).success).toBe(true);
  });
});
