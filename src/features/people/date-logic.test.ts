import { describe, expect, it } from "vitest";
import { relativeContactDate } from "./date-logic";

describe("relativeContactDate", () => {
  it("shows a plain language day count", () => {
    expect(relativeContactDate("2026-12-08T12:00:00.000Z", "2026-12-20", "Africa/Lagos")).toBe("12 days ago");
  });

  it("uses the workspace timezone around midnight", () => {
    const contact = "2026-12-19T23:30:00.000Z";
    expect(relativeContactDate(contact, "2026-12-20", "Africa/Lagos")).toBe("Today");
    expect(relativeContactDate(contact, "2026-12-20", "UTC")).toBe("Yesterday");
  });

  it("labels people with no logged interaction", () => {
    expect(relativeContactDate(null, "2026-12-20", "Africa/Lagos")).toBe("No contact logged");
  });
});
