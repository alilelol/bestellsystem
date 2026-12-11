// Labels for allergen letters (LMIV) and additive numbers as commonly used on German menus.

export const ALLERGENS: Record<string, string> = {
  A: "Glutenhaltiges Getreide",
  B: "Krebstiere",
  C: "Eier",
  D: "Fisch",
  E: "Erdnüsse",
  F: "Soja",
  G: "Milch / Laktose",
  H: "Schalenfrüchte (Nüsse)",
  I: "Sellerie",
  J: "Senf",
  K: "Sesam",
  L: "Schwefeldioxid / Sulfite",
  M: "Lupinen",
  N: "Weichtiere",
};

export const ADDITIVES: Record<string, string> = {
  "1": "mit Farbstoff",
  "2": "mit Konservierungsstoff",
  "3": "mit Antioxidationsmittel",
  "4": "mit Geschmacksverstärker",
  "5": "geschwefelt",
  "6": "geschwärzt",
  "7": "gewachst",
  "8": "mit Phosphat",
  "9": "mit Süßungsmittel",
  "10": "enthält eine Phenylalaninquelle",
  "11": "koffeinhaltig",
};
