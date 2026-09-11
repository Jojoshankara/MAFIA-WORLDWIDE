/* ============================================================
   PRODUCT CATALOG  (starting data only)
   Search ">>> EDIT" for the parts you will want to change.
   ============================================================ */
import type { Colourway, Product } from "../types";

// >>> EDIT: size runs. Used by the products below.
const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const CROP_SIZES = ["XS", "S", "M", "L", "XL"];
const ONE_SIZE = ["ONE SIZE"];

/* Shared colourways. `ink` is the graphic colour that sits on the body. */
// >>> EDIT: colourways. hex = the garment colour, ink = the print colour on it.
const BLACK: Colourway = { name: "Black", hex: "#111111", ink: "#f5f5f5" };
const WHITE: Colourway = { name: "White", hex: "#f7f7f5", ink: "#111111" };
const BROWN: Colourway = { name: "Brown", hex: "#6b4a2f", ink: "#f4ece2" };
const PINK: Colourway = { name: "Pink", hex: "#f2a0bd", ink: "#ffffff" };
const OLIVE: Colourway = { name: "Olive", hex: "#5f6234", ink: "#d9b96a" };
const BLUE: Colourway = { name: "Blue", hex: "#12224a", ink: "#4aa8ff" };
const RED: Colourway = { name: "Red", hex: "#2a0d0d", ink: "#ff5a3c" };
const GREY: Colourway = { name: "Grey", hex: "#b8b8b8", ink: "#111111" };
const BLACK_GOLD: Colourway = { name: "Black / Gold", hex: "#111111", ink: "#c9a227" };
const WHITE_BLUE: Colourway = { name: "White / Blue", hex: "#f7f7f5", ink: "#2f7fd4" };
const BLACK_YELLOW: Colourway = { name: "Black / Yellow", hex: "#111111", ink: "#e8c34a" };

/**
 * Seed catalog — the Mafia Worldwide line. At runtime the live catalog lives in
 * the store so the owner can add and remove pieces from the admin panel; read
 * `useStore(s => s.catalog)` rather than importing this directly.
 */
// >>> EDIT: THE CATALOG. Copy any { ... } block to add a product.
// Required on every product: id, slug, name, price, category, sizes, colours,
// highlights, details, tags, stock. Slug must be unique (it becomes the URL).
// NOTE: this is only the STARTING catalog. Once the site has run once, the
// live catalog lives in the browser and is edited from the owner panel.
export const SEED_PRODUCTS: Product[] = [
  /* ---------------- HEADWEAR ---------------- */
  {
    id: "mw-001",
    slug: "family-business-trucker",
    name: "FAMILY BUSINESS TRUCKER",
    brand: "MAFIA WORLDWIDE",
    desc: "Structured trucker carrying the house rule across the front panel — Don't Discuss The Family Business.",
    price: 350,
    img: null,
    category: "headwear",
    sizes: ONE_SIZE,
    colours: [{ ...BROWN, images: ["/products/family-trucker-brown.webp"] }, { ...BLACK, images: ["/products/family-trucker-black.webp"] }],
    silhouette: "cap",
    graphicText: "DON'T DISCUSS THE FAMILY BUSINESS",
    highlights: [
      "structured 5-panel",
      "front slogan embroidery",
      "breathable mesh back",
      "snapback closure",
      "pre-curved brim",
    ],
    details:
      "Structured five-panel crown, breathable mesh back, pre-curved brim. The house rule runs across the front in three stacked lines with the M mark beneath. Adjustable snapback.",
    tags: ["cap", "trucker", "headwear", "family business", "slogan"],
    stock: 60,
    isNew: true,
  },
  {
    id: "mw-002",
    slug: "crown-trucker",
    name: "CROWN TRUCKER",
    brand: "MAFIA WORLDWIDE",
    desc: "The wordmark and crown, embroidered clean on a two-tone trucker.",
    price: 350,
    img: null,
    category: "headwear",
    sizes: ONE_SIZE,
    colours: [{ ...BROWN, images: ["/products/crown-trucker-brown.webp"] }],
    silhouette: "cap",
    graphicText: "MAFIA",
    highlights: [
      "structured 5-panel",
      "embroidered wordmark and crown",
      "mesh back",
      "snapback closure",
      "two-tone body",
    ],
    details:
      "The quiet one. Wordmark and crown embroidered on the front panel, no slogan, no noise. Two-tone body with a mesh back and adjustable snapback.",
    tags: ["cap", "trucker", "headwear", "crown", "logo"],
    stock: 42,
    isNew: true,
  },
  {
    id: "mw-003",
    slug: "loyalty-trucker",
    name: "LOYALTY TRUCKER",
    brand: "MAFIA WORLDWIDE",
    desc: "Spoil Me With Loyalty, I Can Finance Myself — scripted across a pink two-tone trucker.",
    price: 350,
    img: null,
    category: "headwear",
    sizes: ONE_SIZE,
    colours: [{ ...PINK, images: ["/products/loyalty-trucker-pink.webp"] }],
    silhouette: "cap",
    graphicText: "SPOIL ME WITH LOYALTY, I CAN FINANCE MYSELF",
    highlights: [
      "structured 5-panel",
      "script front embroidery",
      "mesh back",
      "snapback closure",
      "two-tone body",
    ],
    details:
      "Script embroidery across three lines on a pink and white two-tone body. Structured crown, mesh back, adjustable snapback. Says the whole thing before you have to.",
    tags: ["cap", "trucker", "headwear", "loyalty", "slogan", "pink"],
    stock: 38,
    isNew: true,
  },

  /* ---------------- TEES ---------------- */
  {
    id: "mw-004",
    slug: "mask-tee",
    name: "MASK TEE",
    brand: "MAFIA WORLDWIDE",
    desc: "Boxy heavyweight tee carrying the mask motif at centre chest.",
    price: 480,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [{ ...BLACK, images: ["/products/mask-tee-black.webp"] }, { ...WHITE, images: ["/products/mask-tee-white.webp"] }],
    silhouette: "tee",
    graphicText: "MASK",
    highlights: [
      "240 GSM cotton",
      "boxy oversized fit",
      "centre chest graphic",
      "ribbed collar",
      "dropped shoulder",
    ],
    details:
      "240 GSM cotton jersey cut boxy with a dropped shoulder. The mask sits small and central — read across a room, not across a street.",
    tags: ["tee", "t-shirt", "mask", "graphic", "oversized"],
    stock: 96,
    isNew: true,
  },
  {
    id: "mw-005",
    slug: "crown-tee",
    name: "CROWN TEE",
    brand: "MAFIA WORLDWIDE",
    desc: "The restrained one. Small crown wordmark at the left chest, nothing else.",
    price: 450,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [BLACK, WHITE],
    silhouette: "tee",
    graphicText: "MAFIA",
    highlights: [
      "240 GSM cotton",
      "left chest crown mark",
      "boxy fit",
      "ribbed collar",
      "pre-shrunk",
    ],
    details:
      "240 GSM cotton, boxy body, ribbed collar. A small crown wordmark at the left chest in gold on black or gold on white. The whole piece is one detail done properly.",
    tags: ["tee", "t-shirt", "crown", "logo", "minimal"],
    stock: 110,
  },
  {
    id: "mw-006",
    slug: "member-since-2023-tee",
    name: "MEMBER SINCE 2023 TEE",
    brand: "MAFIA WORLDWIDE",
    desc: "Small mark at the front chest, championship ring and the full creed across the back.",
    price: 520,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [BLACK, WHITE],
    silhouette: "tee",
    graphicText: "MEMBER SINCE 2023",
    highlights: [
      "240 GSM cotton",
      "small front chest mark",
      "championship ring back print",
      "boxy oversized fit",
      "water-based ink",
    ],
    details:
      "Quiet at the front, loud at the back. A small wordmark at the chest; the reverse carries the championship ring with Making Ambitions Flourish In Action arced above and MEMBER SINCE 2023 set beneath. Gold on black, black on white.",
    tags: ["tee", "t-shirt", "member", "ring", "2023", "creed", "graphic"],
    stock: 84,
    isNew: true,
  },
  {
    id: "mw-007",
    slug: "graffiti-graphic-tee",
    name: "GRAFFITI GRAPHIC TEE",
    brand: "MAFIA WORLDWIDE",
    desc: "Hand-drawn graffiti wordmark over the ape, framed in laurels.",
    price: 550,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [{ ...BLACK_YELLOW, images: ["/products/graffiti-tee-black.webp"] }, { ...WHITE_BLUE, images: ["/products/graffiti-tee-white.webp"] }],
    silhouette: "tee",
    graphicText: "MAFIA",
    highlights: [
      "240 GSM cotton",
      "hand-drawn graffiti artwork",
      "laurel frame detail",
      "boxy oversized fit",
      "multi-colour print",
    ],
    details:
      "The biggest print we run. Graffiti wordmark over the ape, wrapped in laurels, with the creed set beneath. Yellow on black or blue on white, both on 240 GSM cotton.",
    tags: ["tee", "t-shirt", "graffiti", "ape", "graphic", "statement"],
    stock: 72,
    isNew: true,
  },
  {
    id: "mw-008",
    slug: "creed-crop-tee",
    name: "CREED CROP TEE",
    brand: "MAFIA WORLDWIDE",
    desc: "The creed set in blackletter across a cropped body — Making Ambitions Flourish In Action.",
    price: 380,
    img: null,
    category: "apparel",
    sizes: CROP_SIZES,
    colours: [WHITE, PINK, GREY, BLACK_GOLD],
    silhouette: "crop",
    graphicText: "MAKING AMBITIONS FLOURISH IN ACTION",
    highlights: [
      "220 GSM cotton",
      "cropped boxy body",
      "blackletter creed print",
      "four colourways",
      "ribbed collar",
    ],
    details:
      "The full creed in blackletter across the chest of a cropped, boxy body. White, pink and grey run black ink; the black runs gold.",
    tags: ["crop", "tee", "creed", "acronym", "blackletter"],
    stock: 88,
    isNew: true,
  },

  /* ---------------- TANKS & JERSEYS ---------------- */
  {
    id: "mw-009",
    slug: "prayer-tank",
    name: "PRAYER TANK",
    brand: "MAFIA WORLDWIDE",
    desc: "Praying hands cut through with lightning, printed full front on a dropped-arm tank.",
    price: 400,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [BLACK, WHITE],
    silhouette: "tank",
    graphicText: "PRAYER",
    highlights: [
      "220 GSM cotton",
      "dropped armhole",
      "full front print",
      "lightning and hands artwork",
      "raw-edge finish",
    ],
    details:
      "Dropped armhole, boxy body, full front print — praying hands cut through with lightning. Faith and voltage in the same graphic.",
    tags: ["tank", "vest", "prayer", "hands", "lightning", "summer"],
    stock: 64,
  },
  {
    id: "mw-010",
    slug: "flame-jersey",
    name: "FLAME JERSEY",
    brand: "MAFIA WORLDWIDE",
    desc: "Mesh football jersey with the graffiti mark on the chest and flames running the sleeves.",
    price: 890,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [RED, BLUE],
    silhouette: "jersey",
    graphicText: "MAFIA",
    highlights: [
      "breathable mesh body",
      "all-over flame sublimation",
      "graffiti chest mark",
      "V-neck rib collar",
      "boxy fit",
    ],
    details:
      "Sublimated mesh with flames running the sleeves and shoulders, graffiti mark across the chest. V-neck rib collar, boxy body, built to breathe.",
    tags: ["jersey", "football", "mesh", "flames", "graffiti"],
    stock: 44,
    isNew: true,
  },

  /* ---------------- FLEECE ---------------- */
  {
    id: "mw-011",
    slug: "graffiti-hoodie",
    name: "GRAFFITI HOODIE",
    brand: "MAFIA WORLDWIDE",
    desc: "450 GSM hood with the graffiti mark across the chest and flames down both sleeves.",
    price: 1200,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [{ ...BLUE, images: ["/products/hoodie-blue-front.webp", "/products/hoodie-blue-back.webp"] }, { ...WHITE, images: ["/products/hoodie-white-front.webp", "/products/hoodie-white-back.webp"] }, { ...PINK, images: ["/products/hoodie-pink-front.webp", "/products/hoodie-pink-back.webp"] }],
    silhouette: "hoodie",
    graphicText: "MAFIA",
    highlights: [
      "450 GSM brushed fleece",
      "double-layered hood",
      "graffiti chest print",
      "flame sleeve panels",
      "kangaroo pocket",
    ],
    details:
      "450 GSM brushed-back fleece with a double-layered hood that stands on its own. Graffiti mark across the chest, flames running both sleeves. Deep kangaroo pocket.",
    tags: ["hoodie", "fleece", "graffiti", "flames", "heavyweight"],
    stock: 52,
    isNew: true,
  },
  {
    id: "mw-012",
    slug: "graffiti-sweatpants",
    name: "GRAFFITI SWEATPANTS",
    brand: "MAFIA WORLDWIDE",
    desc: "Matching 450 GSM sweats with the mark down the leg. Built to run with the hoodie.",
    price: 950,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [{ ...BLUE, images: ["/products/sweatpants-blue.webp"] }, { ...WHITE, images: ["/products/sweatpants-white.webp"] }, { ...PINK, images: ["/products/sweatpants-pink.webp"] }],
    silhouette: "pants",
    graphicText: "MAFIA",
    highlights: [
      "450 GSM brushed fleece",
      "graffiti leg print",
      "elasticated cuffed hem",
      "drawcord waist",
      "side seam pockets",
    ],
    details:
      "The other half of the set. Same 450 GSM fleece as the hoodie, graffiti mark running down the leg, drawcord waist and cuffed hem. Buy them together or explain yourself.",
    tags: ["sweatpants", "joggers", "fleece", "graffiti", "set"],
    stock: 50,
  },

  /* ---------------- CROPS & SHIRTING ---------------- */
  {
    id: "mw-013",
    slug: "raglan-crop",
    name: "RAGLAN CROP",
    brand: "MAFIA WORLDWIDE",
    desc: "Contrast raglan sleeves on a cropped body, with the portrait printed front and centre.",
    price: 420,
    img: null,
    category: "apparel",
    sizes: CROP_SIZES,
    colours: [BLUE, PINK],
    silhouette: "crop",
    graphicText: "PORTRAIT",
    highlights: [
      "220 GSM cotton",
      "contrast raglan sleeves",
      "cropped body",
      "portrait front print",
      "ribbed collar",
    ],
    details:
      "Cropped body with contrast raglan sleeves in blue or pink, portrait print front and centre. 220 GSM cotton with a ribbed collar.",
    tags: ["crop", "raglan", "portrait", "baseball", "tee"],
    stock: 58,
    isNew: true,
  },
  {
    id: "mw-014",
    slug: "crown-work-shirt",
    name: "CROWN WORK SHIRT",
    brand: "MAFIA WORLDWIDE",
    desc: "Boxy short-sleeve work shirt with the crown embroidered at the chest.",
    price: 780,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [BLACK, { ...OLIVE, images: ["/products/members-work-shirt-olive.webp"] }],
    silhouette: "shirt",
    graphicText: "CROWN",
    highlights: [
      "washed cotton twill",
      "embroidered crown",
      "boxy short-sleeve cut",
      "camp collar",
      "corozo buttons",
    ],
    details:
      "Washed cotton twill, boxy short-sleeve body, camp collar and corozo buttons. The crown sits embroidered at the chest in gold. Black or olive.",
    tags: ["shirt", "work shirt", "workwear", "crown", "camp collar"],
    stock: 36,
  },
  {
    id: "mw-015",
    slug: "sports-jersey-34",
    name: "SPORTS JERSEY 34",
    brand: "MAFIA WORLDWIDE",
    desc: "Black football jersey with red trim, lightning shoulders and the 34 front and back.",
    price: 890,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [BLACK],
    silhouette: "jersey",
    graphicText: "34",
    highlights: [
      "breathable mesh body",
      "ribbed contrast collar",
      "lightning shoulder panels",
      "globe mark at chest",
      "number 34 front and back",
    ],
    details:
      "Black body with red and white ribbed collar and red sleeve trim. Lightning panels across both shoulders. Front carries the globe mark above the 34 with the wordmark beneath; the back reverses it.",
    tags: ["jersey", "football", "mesh", "34", "sports", "globe"],
    stock: 40,
    isNew: true,
  },
  {
    id: "mw-016",
    slug: "cross-tee",
    name: "CROSS TEE",
    brand: "MAFIA WORLDWIDE",
    desc: "Distressed wordmark over a bleeding red cross. The heaviest graphic in the line.",
    price: 560,
    img: null,
    category: "apparel",
    sizes: APPAREL_SIZES,
    colours: [BLACK],
    silhouette: "tee",
    graphicText: "CROSS",
    highlights: [
      "240 GSM cotton",
      "distressed wordmark",
      "oversized red cross print",
      "boxy heavy fit",
      "worldwide text detail",
    ],
    details:
      "A deep red cross printed large and rough, the wordmark distressed across the top of it, worldwide text stacked through the centre. Printed on 240 GSM black cotton with a boxy heavy fit.",
    tags: ["tee", "t-shirt", "cross", "distressed", "graphic", "worldwide"],
    stock: 48,
    isNew: true,
  },
];


// >>> EDIT: the shop menu. Order here = order in the navigation.
export const CATEGORIES: { slug: string; label: string }[] = [
  { slug: "new", label: "New Drops" },
  { slug: "apparel", label: "Apparel" },
  { slug: "headwear", label: "Headwear" },
  { slug: "accessories", label: "Accessories" },
  { slug: "archive", label: "Archive" },
];

/**
 * The photo to show wherever there is room for only one — a cart line, the
 * checkout summary, a receipt, a search result.
 *
 * Seed products carry their photography on the colourways rather than on the
 * product, so `img` is null on all of them. Reading it directly meant every
 * one of those places fell back to a grey letter tile, including the checkout
 * summary, at the exact moment a shopper is deciding whether to trust the
 * site with a card number. This prefers an explicit product image, then the
 * first colourway that has one.
 */
export function primaryImage(product: Product): string | null {
  if (product.img) return product.img;
  for (const colour of product.colours) {
    const shot = colour.images?.[0];
    if (shot) return shot;
  }
  return null;
}

/**
 * Categories worth showing, given what is actually in stock.
 *
 * Accessories and Archive both shipped in the navigation with no products
 * behind them, so two of the five links led to an empty page. Deriving the
 * list keeps that honest by itself: a category appears the moment the owner
 * files something under it, and disappears when the last piece goes.
 * "New Drops" is kept regardless — it is a view of the catalogue, not a
 * category products are filed under.
 */
export function visibleCategories(
  catalog: Product[]
): { slug: string; label: string }[] {
  return CATEGORIES.filter(
    (c) => c.slug === "new" || catalog.some((p) => p.category === c.slug)
  );
}

export function findBySlug(list: Product[], slug: string): Product | undefined {
  return list.find((p) => p.slug === slug);
}

export function filterByCategory(list: Product[], slug: string): Product[] {
  if (slug === "new") return list.filter((p) => p.isNew);
  if (slug === "all") return list;
  return list.filter((p) => p.category === slug);
}

export function searchIn(list: Product[], query: string): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return list.filter((p) =>
    [p.name, p.desc, p.category, ...p.colours.map((c) => c.name), ...p.tags]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );
}

/** URL-safe slug from a product name, de-duplicated against the live catalog. */
export function slugify(name: string, taken: string[] = []): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "piece";
  if (!taken.includes(base)) return base;
  let n = 2;
  while (taken.includes(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
