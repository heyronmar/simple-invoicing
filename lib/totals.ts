import type { LineItem } from "./types";

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** "none" unit = flat amount (the rate); otherwise quantity × rate. */
export function lineAmount(item: Pick<LineItem, "unitType" | "quantity" | "rate">): number {
  const rate = Number(item.rate) || 0;
  if (item.unitType === "none") return round2(rate);
  return round2((Number(item.quantity) || 0) * rate);
}

export function computeTotals(items: LineItem[], taxRate: number | null) {
  const subtotal = round2(items.reduce((sum, i) => sum + lineAmount(i), 0));
  const tax = taxRate ? round2((subtotal * taxRate) / 100) : 0;
  return { subtotal, tax, total: round2(subtotal + tax) };
}
