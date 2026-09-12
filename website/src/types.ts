export type Category = "apparel" | "headwear" | "accessories" | "archive";

/** A colourway the garment is produced in. */
export interface Colourway {
  /** Display name, e.g. "Black". */
  name: string;
  /** Photos of this colourway, front first then back. Falls back to
      product.img, then to a generated silhouette. */
  images?: string[];
  /** Garment body colour. */
  hex: string;
  /** Print / graphic colour that sits on the body. */
  ink: string;
}

/* ============================================================
   THE PRODUCT DETAIL PAGE, AS A MODEL
   One shape, read by the storefront and written by the admin
   panel. Neither owns it: both render from the same object, which
   is what keeps the owner's preview honest — the preview is the
   real page, given the draft.
   ============================================================ */

/** What the shop charges in. The symbol lives with the code. */
export type CurrencyCode = "GHS" | "USD" | "EUR" | "GBP";

/** One line of the technical specification list. Ordered by the owner. */
export interface ProductSpec {
  label: string;
  value: string;
}

/** A photograph in the product's sequence. */
export interface ProductImage {
  id: string;
  url: string;
  /** Meaningful description. Empty means decorative, which for a
      garment photograph is almost always the wrong answer. */
  alt: string;
  /** Where the subject sits in the frame, 0..1 from the top left. */
  focalX: number;
  focalY: number;
  /** Per-image nudge, 0.5–2, for a shot framed too tight or too loose. */
  scale: number;
}

/**
 * One size of one product.
 *
 * `visible` is whether it is offered at all; `inStock` is whether it can be
 * bought today. Keeping them apart means a size can be retired without
 * pretending it sold out, and a sold-out size still shows — struck through —
 * so a customer can see it exists and will return.
 */
export interface ProductVariant {
  size: string;
  visible: boolean;
  inStock: boolean;
}

/** The size chart behind the Size Guide control. */
export interface SizeGuide {
  notes: string;
  /** Measurement names, e.g. ["Chest", "Length", "Shoulder", "Sleeve"]. */
  columns: string[];
  rows: { size: string; values: string[] }[];
}

/** The copy behind the Care Instructions control. */
export interface CareInstructions {
  composition: string;
  washing: string;
  drying: string;
  ironing: string;
  other: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  desc: string;
  price: number;
  compareAt?: number;
  img: string | null;
  category: Category;
  sizes: string[];
  colours: Colourway[];
  /** Short label rendered on the garment swatch in place of photography. */
  graphicText?: string;
  /** Silhouette drawn when there is no product photograph. */
  silhouette?:
    | "tee"
    | "crop"
    | "tank"
    | "hoodie"
    | "jersey"
    | "pants"
    | "cap"
    | "snapback"
    | "shirt";
  highlights: string[];
  details: string;
  tags: string[];
  stock: number;
  isNew?: boolean;

  /* ---- the product detail page ----
     Optional throughout, because a product added before any of this
     existed must still render. Every reader falls back rather than
     assuming these are filled in. */
  currency?: CurrencyCode;
  /** e.g. "Model is 6'0\" wearing Size M" is built from these two. */
  modelHeight?: string;
  sampleSize?: string;
  /** Where "< Back" goes. Defaults to the shop when unset. */
  backLink?: string;
  specs?: ProductSpec[];
  images?: ProductImage[];
  variants?: ProductVariant[];
  sizeGuide?: SizeGuide;
  care?: CareInstructions;
  /** Product ids, in the order the owner wants them shown. Empty means
      fall back to picking by category, which is what happened before. */
  recommendations?: string[];
}

export interface CartLine {
  id: string;
  productId: string;
  name: string;
  price: number;
  img: string | null;
  size: string;
  colour: string;
  quantity: number;
  slug: string;
}

export interface OrderCustomer {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  shipping: {
    address: string;
    city: string;
    state: string;
    postal: string;
    country: string;
  };
}

/**
 * Where an order has got to.
 *
 * `pending` is what checkout writes, and it is the honest answer: no money
 * has been taken, because no payment processor is connected yet. Showing
 * "Paid" there would be the shop lying to the customer.
 */
export type OrderStatus =
  | "pending"
  | "paid"
  | "shipped"
  | "delivered"
  | "cancelled";

/** Kept only so an old backup file still parses. Accounts live in Supabase. */
export interface Account {
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface SessionUser {
  name: string;
  email: string;
  role: "customer" | "owner";
}

export interface Order {
  orderNumber: string;
  /** Email of the signed-in account that placed it, if any. */
  userEmail?: string;
  paymentRef: string;
  paymentMethod: string;
  customer: OrderCustomer;
  items: CartLine[];
  subtotal: number;
  shipping: number;
  discount: number;
  tax: number;
  total: number;
  timestamp: string;
  /** Absent on an order built locally before it reaches the database. */
  status?: OrderStatus;
}

/* ---------------- Carousel ---------------- */

/**
 * What kind of thing a slide's media actually is. Each kind gets its own
 * renderer — a GLB is not an <img> with a different extension.
 *   image     — jpg/png/webp/avif, drawn as <img>
 *   video     — mp4/webm, drawn as <video>
 *   animation — animated gif/webp/apng as <img>, or a Lottie .json player
 *   model3d   — glb/gltf, drawn in a WebGL canvas the visitor can orbit
 */
export type MediaKind = "image" | "video" | "animation" | "model3d";

/** Everything needed to render one piece of media, whatever its kind. */
export interface SlideMedia {
  /** Data URL for an upload, or a path/URL for a hosted asset. */
  src: string;
  kind: MediaKind;
  /** Still shown while a video or model loads, and if it fails. */
  poster?: string | null;
  /** Describes the media for screen readers. */
  alt?: string;
  /** model3d only: auto-rotate the model when nobody is dragging it. */
  autoRotate?: boolean;
  /** model3d only: let the visitor orbit and zoom. */
  interactive?: boolean;
  /** video/animation only: loop playback. */
  loop?: boolean;
}

export interface Slide {
  id: string;
  /** Linked product — supplies the garment swatch, price and CTA target. */
  productId: string | null;
  /** Custom media as a data URL. Overrides the product swatch when set. */
  media: string | null;
  /**
   * Legacy field kept so slides saved before the multi-media upgrade keep
   * working. `richMedia` wins whenever it is set.
   */
  mediaType: "image" | "video";
  /** Full media description. Set by the media picker; supersedes `media`. */
  richMedia?: SlideMedia | null;
  /** null = follow the linked product's name. */
  headline: string | null;
  /** null = follow the linked product's description. */
  description: string | null;
  /** null = follow the linked product's page. */
  ctaHref: string | null;
  ctaLabel: string;
  visible: boolean;
}

/* ---------------- Editable site copy & assets ---------------- */

/** Per-image size and position tweak, applied wherever that photo renders. */
export interface ImageAdjust {
  /** 1 = fit as-is. 1.2 = 20% larger. */
  scale: number;
  /** Horizontal nudge, percent of the frame. */
  x: number;
  /** Vertical nudge, percent of the frame. */
  y: number;
}

export interface SiteSettings {
  /** Data URL overriding the packaged logo. */
  logo: string | null;
  /** Data URL overriding the packaged favicon. */
  favicon: string | null;
  brandName: string;
  tagline: string;
  /** Small cue under the tagline on the runway. */
  runwayCue: string;
  bannerText: string;
  bannerEnabled: boolean;
  collectionSubtitle: string;
  journalSubtitle: string;
  footerBlurb: string;
  newsletterNote: string;
  /** Keyed by image path, e.g. "/products/mask-tee-black.webp". */
  imageAdjust: Record<string, ImageAdjust>;
  /** The live hero, as visitors see it. */
  hero: HeroSettings;
  /**
   * The owner's unpublished working copy. The admin panel edits this and
   * previews it; Publish copies it over `hero`. null means no pending edits.
   */
  heroDraft: HeroSettings | null;
  /** Size, movement and navigation settings for both carousels. */
  carousel: CarouselSettings;
  /**
   * The owner's unapplied working copy, same idea as `heroDraft`. The admin
   * panel edits and previews this; Apply copies it over `carousel`.
   * null means no pending edits.
   */
  carouselDraft: CarouselSettings | null;
  /** The entrance a visitor passes through before the shop. */
  entrance: EntranceSettings;
  /** The owner's unpublished entrance, same idea as `heroDraft`. */
  entranceDraft: EntranceSettings | null;
}

/* ---------------- Hero ---------------- */

export type HeroAlign = "left" | "centre" | "right";
export type HeroHeight = "compact" | "standard" | "tall" | "full";
/** How the headline is set. */
export type HeroTypeface = "display" | "serif" | "mono";
/** Entrance treatment for the hero copy. */
export type HeroAnimation = "none" | "fade" | "rise" | "stagger";

export interface HeroSettings {
  enabled: boolean;
  title: string;
  subtitle: string;
  /** Small line above the title. */
  eyebrow: string;
  /** Background media — image, video, animation or 3D model. */
  media: SlideMedia | null;
  /** Solid colour behind the media, and the fallback when there is none. */
  backgroundColour: string | null;
  /** 0–100. How much the media is darkened so type stays legible. */
  overlay: number;
  align: HeroAlign;
  height: HeroHeight;
  typeface: HeroTypeface;
  animation: HeroAnimation;
  /** Headline size multiplier, 0.6–1.8. */
  titleScale: number;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  /** Per-element visibility, so the owner can strip the hero right back. */
  showEyebrow: boolean;
  showTitle: boolean;
  showSubtitle: boolean;
  showCta: boolean;
  showSecondary: boolean;
  showScrollCue: boolean;
}

/**
 * The entrance, shown once before the shop.
 *
 * Deliberately the same shape as the hero. The owner already knows those
 * controls and the renderer already takes them as a prop, so this is one
 * component configured twice rather than a second one to keep in step.
 */
export interface EntranceSettings extends HeroSettings {
  /**
   * Whether someone who has already come through it this visit sees it
   * again. On, a returning shopper goes straight to the shop; off, it is
   * shown every time, which is what an owner previewing it wants.
   */
  showOncePerSession: boolean;
}

/* ---------------- Carousel ---------------- */

export type CarouselDirection = "forward" | "reverse";

export interface CarouselSettings {
  /* --- item size --- */
  /** Track item width in px at desktop. */
  itemWidth: number;
  /** Track item height in px at desktop. */
  itemHeight: number;
  /** Item never grows past this, whatever the viewport. */
  maxItemWidth: number;
  /** Space between items, px. */
  gap: number;
  /** Items in view — one per breakpoint, so mobile is not a shrunk desktop. */
  visibleDesktop: number;
  visibleTablet: number;
  visibleMobile: number;
  /** "auto" uses itemWidth/itemHeight; anything else is a CSS aspect-ratio. */
  aspectRatio: string;

  /* --- home runway ---
     The runway draws its looks on a fixed 1440x900 stage that is then scaled
     to cover the viewport, so it needs its own size. Sharing the carousel's
     figure would mean one number describing both a card in a row and a
     full-height look on a hero stage. */
  runwayItemWidth: number;
  runwayItemHeight: number;

  /* --- movement --- */
  direction: CarouselDirection;
  /** Runway travel speed, stage px per second. */
  speed: number;
  /** Slide transition length, ms. */
  transitionMs: number;
  autoPlay: boolean;
  /** Pause between automatic advances, ms. */
  autoPlayMs: number;
  /** Items advanced per arrow press or automatic step. */
  itemsPerMove: number;
  /** Wrap around at the ends instead of stopping. */
  loop: boolean;

  /* --- navigation --- */
  showArrows: boolean;
  showDots: boolean;
}
