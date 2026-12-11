/** "8,50" / "8.5" / "8" -> 850. Returns null if not a valid amount. */
export function parseEuro(input: string): number | null {
  const s = input.trim().replace(/\s|€/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

/** 850 -> "8,50" (for input fields) */
export const centsToInput = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
