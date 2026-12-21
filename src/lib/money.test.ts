import { describe, expect, it } from "vitest";
import { dateInTimezone } from "@/features/planning/date-logic";
import { formatMinor, parseMoneyToMinor } from "./money";

describe("parseMoneyToMinor", () => {
  it.each([
    ["0", BigInt("0")],
    ["0.01", BigInt("1")],
    ["0.1", BigInt("10")],
    ["1,500.50", BigInt("150050")],
    ["1,000,000.99", BigInt("100000099")],
  ])("parses %s as integer minor units", (input, expected) => {
    expect(parseMoneyToMinor(input)).toBe(expected);
  });

  it.each(["", " ", "-1", "-0.01", "1.234", "1,00", "1,0000", "1e3", "NaN", "1.00x"])(
    "rejects invalid amount %s",
    (input) => expect(() => parseMoneyToMinor(input)).toThrow(),
  );

  it("rejects values outside PostgreSQL bigint range", () => {
    expect(() => parseMoneyToMinor("92,233,720,368,547,758.08")).toThrow(/supported account limit/);
  });
});

describe("formatMinor", () => {
  it.each([
    [BigInt("0"), "NGN", "₦0.00"],
    [BigInt("1"), "NGN", "₦0.01"],
    [BigInt("100099"), "NGN", "₦1,000.99"],
    [BigInt("100000099"), "NGN", "₦1,000,000.99"],
    [-BigInt("50"), "NGN", "-₦0.50"],
  ])("formats %s minor units in %s", (minor, currency, expected) => {
    expect(formatMinor(minor, currency)).toBe(expected);
  });

  it("keeps fractional amounts exact without floating-point arithmetic", () => {
    const tenth = parseMoneyToMinor("0.10");
    const fifth = parseMoneyToMinor("0.20");
    expect(tenth + fifth).toBe(BigInt("30"));
    expect(formatMinor(tenth + fifth, "NGN")).toBe("₦0.30");
  });

  it("rejects unsafe numeric minor-unit inputs", () => {
    expect(() => formatMinor(0.1, "NGN")).toThrow(/safe integer/);
  });
});

it("uses Lagos calendar dates across the November-to-December midnight boundary", () => {
  expect(dateInTimezone(new Date("2026-11-30T22:30:00.000Z"), "Africa/Lagos")).toBe("2026-11-30");
  expect(dateInTimezone(new Date("2026-11-30T23:30:00.000Z"), "Africa/Lagos")).toBe("2026-12-01");
});
