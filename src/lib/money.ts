const MAX_MINOR = BigInt("9223372036854775807");

function toMinorUnits(value: bigint | number | string): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) throw new Error("Money must be a safe integer number of minor units.");
    return BigInt(value);
  }
  if (!/^-?\d+$/.test(value)) throw new Error("Money must be an integer number of minor units.");
  return BigInt(value);
}

export function parseMoneyToMinor(input: string): bigint {
  const value = input.trim();
  const pattern = /^(?:(?:\d{1,3}(?:,\d{3})+)|\d+)(?:\.\d{1,2})?$/;
  if (!pattern.test(value)) throw new Error("Enter a non-negative amount with up to two decimal places.");

  const [whole = "0", fraction = ""] = value.split(".");
  const major = BigInt(whole.replaceAll(",", ""));
  const minor = major * BigInt("100") + BigInt(fraction.padEnd(2, "0"));
  if (minor > MAX_MINOR) throw new Error("Amount is larger than the supported account limit.");
  return minor;
}

export function formatMinor(minor: bigint | number | string, currency: string): string {
  const amount = toMinorUnits(minor);
  const absolute = amount < BigInt("0") ? -amount : amount;
  const whole = absolute / BigInt("100");
  const fraction = (absolute % BigInt("100")).toString().padStart(2, "0");
  const groupedWhole = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 }).format(whole);
  const formatter = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const template = formatter.formatToParts(amount < BigInt("0") ? -BigInt("1") : BigInt("1"));
  let insertedInteger = false;
  return template.map((part) => {
    if (part.type === "integer") {
      if (insertedInteger) return "";
      insertedInteger = true;
      return groupedWhole;
    }
    if (part.type === "fraction") return fraction;
    return part.value;
  }).join("");
}
