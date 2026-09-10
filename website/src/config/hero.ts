/* ============================================================
   HERO & CAROUSEL DEFAULTS
   These are the starting values. The owner panel overrides them
   and its changes are what visitors see — edit here only to
   change what a fresh install (or a "Reset" button) falls back to.
   Search for ">>> EDIT" to find the parts worth changing.
   ============================================================ */
import type { CarouselSettings, HeroSettings } from "../types";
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

// >>> EDIT: how the carousel looks and moves out of the box.
export const DEFAULT_CAROUSEL: CarouselSettings = {
  /* size */
  itemWidth: 460,
  itemHeight: 560,
  maxItemWidth: 720,
  gap: 70,
  visibleDesktop: 3,
  visibleTablet: 2,
  visibleMobile: 1,
  aspectRatio: "auto",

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
