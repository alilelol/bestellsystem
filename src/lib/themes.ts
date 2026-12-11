// Shop designs. Each restaurant picks one in the admin panel; its brand color is used on top.
// Class strings are written out in full so Tailwind finds them.

export type Theme = {
  key: string;
  name: string;
  description: string;
  page: string; // page background + base text
  header: string; // header block (brand color is set via --brand)
  headerTitle: string;
  headerSub: string;
  bar: string; // sticky bar with mode/postcode/categories
  chip: string; // category chips
  card: string; // dish cards and panels
  title: string; // dish names, section titles
  text: string; // descriptions
  muted: string;
  heading: string; // font for big headings
  dark: boolean;
};

export const THEMES: Theme[] = [
  {
    key: "klassisch",
    name: "Klassisch",
    description: "Farbiger Kopfbereich, helle Karte. Passt zu jeder Pizzeria.",
    page: "bg-neutral-100 text-neutral-900",
    header: "bg-[var(--brand)] text-white",
    headerTitle: "text-white",
    headerSub: "text-white/90",
    bar: "bg-white/95 border-neutral-200",
    chip: "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400",
    card: "bg-white ring-1 ring-neutral-200 shadow-sm",
    title: "text-neutral-900",
    text: "text-neutral-600",
    muted: "text-neutral-400",
    heading: "font-sans",
    dark: false,
  },
  {
    key: "dunkel",
    name: "Dunkel",
    description: "Schwarzer Hintergrund, Akzente in deiner Farbe. Modern, für Burger & Grill.",
    page: "bg-neutral-950 text-neutral-100",
    header: "bg-neutral-900 text-white border-b-4 border-[var(--brand)]",
    headerTitle: "text-white",
    headerSub: "text-neutral-300",
    bar: "bg-neutral-950/95 border-neutral-800",
    chip: "border-neutral-700 bg-neutral-900 text-neutral-200 hover:border-neutral-500",
    card: "bg-neutral-900 ring-1 ring-neutral-800",
    title: "text-white",
    text: "text-neutral-400",
    muted: "text-neutral-500",
    heading: "font-sans",
    dark: true,
  },
  {
    key: "minimal",
    name: "Minimal",
    description: "Viel Weiß, klare Linien. Wirkt hochwertig, z. B. für Sushi.",
    page: "bg-white text-neutral-900",
    header: "bg-white text-neutral-900 border-b border-neutral-200",
    headerTitle: "text-neutral-900",
    headerSub: "text-neutral-500",
    bar: "bg-white/95 border-neutral-200",
    chip: "border-transparent bg-neutral-100 text-neutral-700 hover:bg-neutral-200",
    card: "bg-white ring-1 ring-neutral-200",
    title: "text-neutral-900",
    text: "text-neutral-500",
    muted: "text-neutral-400",
    heading: "font-sans tracking-tight",
    dark: false,
  },
  {
    key: "trattoria",
    name: "Trattoria",
    description: "Cremefarben mit Serifenschrift. Gemütlich, italienisch.",
    page: "bg-[#faf6ee] text-[#2b2118]",
    header: "bg-[#2b2118] text-[#faf6ee]",
    headerTitle: "text-[#faf6ee]",
    headerSub: "text-[#e9dfcc]",
    bar: "bg-[#faf6ee]/95 border-[#e9dfcc]",
    chip: "border-[#e0d3bb] bg-white text-[#5a4632] hover:border-[#b9a283]",
    card: "bg-white ring-1 ring-[#eadfca] shadow-sm",
    title: "text-[#2b2118]",
    text: "text-[#6b5a48]",
    muted: "text-[#a8957d]",
    heading: "font-serif",
    dark: false,
  },
  {
    key: "frisch",
    name: "Frisch",
    description: "Helle Pastelltöne in deiner Farbe. Für Bowls, Salate, Asia.",
    page: "bg-[color-mix(in_srgb,var(--brand)_6%,white)] text-neutral-900",
    header: "bg-[color-mix(in_srgb,var(--brand)_18%,white)] text-neutral-900",
    headerTitle: "text-neutral-900",
    headerSub: "text-neutral-700",
    bar: "bg-white/95 border-[color-mix(in_srgb,var(--brand)_20%,white)]",
    chip: "border-transparent bg-[color-mix(in_srgb,var(--brand)_12%,white)] text-neutral-800 hover:bg-[color-mix(in_srgb,var(--brand)_20%,white)]",
    card: "bg-white shadow-sm ring-1 ring-[color-mix(in_srgb,var(--brand)_15%,white)]",
    title: "text-neutral-900",
    text: "text-neutral-600",
    muted: "text-neutral-400",
    heading: "font-sans",
    dark: false,
  },
  {
    key: "street",
    name: "Street",
    description: "Laut und kräftig: dicke Schrift, harte Kanten. Für Döner & Imbiss.",
    page: "bg-[#fff8e1] text-neutral-950",
    header: "bg-neutral-950 text-white",
    headerTitle: "text-[var(--brand)] uppercase",
    headerSub: "text-white",
    bar: "bg-[#fff8e1]/95 border-neutral-950",
    chip: "border-2 border-neutral-950 bg-white text-neutral-950 font-bold hover:bg-neutral-950 hover:text-white",
    card: "bg-white border-2 border-neutral-950 shadow-[4px_4px_0_#0a0a0a]",
    title: "text-neutral-950 font-extrabold",
    text: "text-neutral-700",
    muted: "text-neutral-500",
    heading: "font-sans font-black uppercase",
    dark: false,
  },
];

export const getTheme = (key: string | null | undefined) => THEMES.find((t) => t.key === key) ?? THEMES[0];

export const BRAND_COLORS = ["#c0392b", "#e67e22", "#d4a017", "#27ae60", "#16a085", "#2980b9", "#8e44ad", "#2c3e50", "#111111"];
