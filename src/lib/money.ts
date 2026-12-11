const fmt = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

/** 1250 -> "12,50 €" */
export const euro = (cents: number) => fmt.format(cents / 100);
