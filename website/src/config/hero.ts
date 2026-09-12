/* ============================================================
   HERO & CAROUSEL DEFAULTS
   These are the starting values. The owner panel overrides them
   and its changes are what visitors see — edit here only to
   change what a fresh install (or a "Reset" button) falls back to.
   Search for ">>> EDIT" to find the parts worth changing.
   ============================================================ */
import type {
  CarouselSettings,
  EntranceSettings,
  HeroSettings,
} from "../types";
import { BRAND } from "./brand";

// >>> EDIT: the hero a fresh install starts with.
export const DEFAULT_HERO: HeroSettings = {
  enabled: true,
  eyebrow: "Accra · Est. 2023",
  title: "MADE FOR THE DAYS BEFORE ANYBODY CLAPPED",
  subtitle:
    "Small-batch apparel, headwear and accessories out of Accra. Heavy fabrics, numbered runs, no restocks.",
  media: null,
  backgroundColour: null,
  /** 0 = untouched media, 100 = fully darkened. */
  overlay: 38,
  align: "left",
  height: "standard",
  typeface: "display",
  animation: "stagger",
  titleScale: 1,
  ctaLabel: "Shop the drop",
  ctaHref: "/shop/new",
  secondaryLabel: "Read the journal",
  secondaryHref: "/journal",
  showEyebrow: true,
  showTitle: true,
  showSubtitle: true,
  showCta: true,
  showSecondary: true,
  showScrollCue: true,
};

/** Used when the owner has never touched the hero copy. */
export const HERO_FALLBACK_TITLE = BRAND.tagline;

/* ---------------- responsive caps ----------------
   These are hard ceilings the owner's settings are measured against, not
   replacements for them. A phone is never wide enough for a desktop item,
   so the item is capped by the viewport there whatever is configured. */

/** Share of the phone viewport one item may occupy. The remainder is what
    lets the next item peek in and show the carousel can be swiped. */
export const MOBILE_ITEM_VW = 78;
/** Widest an item may get on a phone, whatever the owner configured. */
export const MOBILE_MAX_ITEM_PX = 300;
/** Room reserved for page and viewport padding when fitting items on screen. */
export const CAROUSEL_EDGE_PX = 80;

// >>> EDIT: how the carousel looks and moves out of the box.
export const DEFAULT_CAROUSEL: CarouselSettings = {
  /* size */
  itemWidth: 280,
  itemHeight: 350,
  maxItemWidth: 320,
  gap: 20,
  visibleDesktop: 3,
  visibleTablet: 2,
  visibleMobile: 1,
  // Portrait by default: garments read better tall than square, and a ratio
  // means the item keeps its proportions at every width.
  aspectRatio: "4 / 5",

  /* home runway — larger, because the stage is a full viewport */
  runwayItemWidth: 460,
  runwayItemHeight: 560,

  /* movement */
  direction: "forward",
  speed: 58,
  transitionMs: 650,
  autoPlay: true,
  autoPlayMs: 5000,
  itemsPerMove: 1,
  loop: true,

  /* navigation */
  showArrows: true,
  showDots: true,
};

/* ---------------- guards ---------------- */

/** Keep a number inside a sane range whatever the owner typed. */
export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Owner-entered sizes reach the DOM as inline styles, so they are clamped
 * here rather than trusted. A 0px item or a 40,000px gap would break the
 * layout in ways no CSS could rescue.
 */
export const CAROUSEL_LIMITS = {
  itemWidth: [120, 1200] as const,
  itemHeight: [120, 1200] as const,
  runwayItemWidth: [160, 1000] as const,
  runwayItemHeight: [160, 1000] as const,
  maxItemWidth: [160, 2000] as const,
  gap: [0, 240] as const,
  visible: [1, 8] as const,
  speed: [0, 400] as const,
  transitionMs: [0, 3000] as const,
  autoPlayMs: [1200, 30000] as const,
  itemsPerMove: [1, 8] as const,
};

/** Normalise stored carousel settings so a bad value can never ship to CSS. */
export function safeCarousel(c: CarouselSettings): CarouselSettings {
  const L = CAROUSEL_LIMITS;
  return {
    ...c,
    itemWidth: clampNumber(c.itemWidth, ...L.itemWidth),
    itemHeight: clampNumber(c.itemHeight, ...L.itemHeight),
    runwayItemWidth: clampNumber(c.runwayItemWidth, ...L.runwayItemWidth),
    runwayItemHeight: clampNumber(c.runwayItemHeight, ...L.runwayItemHeight),
    maxItemWidth: clampNumber(c.maxItemWidth, ...L.maxItemWidth),
    gap: clampNumber(c.gap, ...L.gap),
    visibleDesktop: Math.round(clampNumber(c.visibleDesktop, ...L.visible)),
    visibleTablet: Math.round(clampNumber(c.visibleTablet, ...L.visible)),
    visibleMobile: Math.round(clampNumber(c.visibleMobile, ...L.visible)),
    speed: clampNumber(c.speed, ...L.speed),
    transitionMs: clampNumber(c.transitionMs, ...L.transitionMs),
    autoPlayMs: clampNumber(c.autoPlayMs, ...L.autoPlayMs),
    itemsPerMove: Math.round(clampNumber(c.itemsPerMove, ...L.itemsPerMove)),
  };
}

/* ============================================================
   THE ENTRANCE
   Quiet by default, and off by default: a shop that suddenly
   grows a splash screen because the code shipped is not the
   owner's decision to discover. They turn it on.
   ============================================================ */

export const DEFAULT_ENTRANCE: EntranceSettings = {
  ...DEFAULT_HERO,
  enabled: false,
  eyebrow: "Accra · Est. 2023",
  title: "MAFIA",
  subtitle: "Making Ambitions Flourish In Action",
  ctaLabel: "Enter",
  ctaHref: "/",
  secondaryLabel: "",
  secondaryHref: "",
  showSecondary: false,
  showScrollCue: false,
  height: "full",
  align: "centre",
  // Nothing moving, nothing to read past. One line, one way in.
  animation: "fade",
  showOncePerSession: true,
};
