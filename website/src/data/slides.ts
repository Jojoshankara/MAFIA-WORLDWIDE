import type { Slide } from "../types";
import { SEED_PRODUCTS } from "./products";

/** How many pieces walk the runway by default. */
export const RUNWAY_SIZE = 7;

/** Seed the carousel from the first pieces in the catalog. */
export function seedSlides(): Slide[] {
  return SEED_PRODUCTS.slice(0, RUNWAY_SIZE).map((p, i) => ({
    id: `slide-${i + 1}`,
    productId: p.id,
    media: null,
    mediaType: "image" as const,
    headline: p.name,
    description: p.desc,
    ctaLabel: "Preorder",
    ctaHref: `/product/${p.slug}`,
    visible: true,
  }));
}
