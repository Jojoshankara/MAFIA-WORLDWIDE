import type { Product, Slide } from "../types";

/** A slide with its inherited fields filled in from the linked product. */
export interface ResolvedSlide {
  slide: Slide;
  product: Product | null;
  headline: string;
  description: string;
  ctaHref: string;
  ctaLabel: string;
}

/**
 * Slides may leave headline/description/link null, meaning "follow the linked
 * product". Resolving at render time keeps the carousel in step with the
 * inventory automatically — renaming a product updates its slide.
 */
export function resolveSlide(slide: Slide, catalog: Product[]): ResolvedSlide {
  const product = slide.productId
    ? catalog.find((p) => p.id === slide.productId) ?? null
    : null;
  return {
    slide,
    product,
    headline: slide.headline ?? product?.name ?? "Untitled slide",
    description: slide.description ?? product?.desc ?? "",
    ctaHref: slide.ctaHref ?? (product ? `/product/${product.slug}` : "/shop/all"),
    ctaLabel: slide.ctaLabel || "Shop now",
  };
}

/** Build a slide that simply mirrors a product. */
export function slideForProduct(product: Product): Slide {
  return {
    id: `slide-${product.id}-${Date.now().toString(36)}`,
    productId: product.id,
    media: null,
    mediaType: "image",
    headline: null,
    description: null,
    ctaLabel: "Shop now",
    ctaHref: null,
    visible: true,
  };
}

/** True when a slide holds nothing the owner authored by hand. */
export function isPlainSlide(slide: Slide): boolean {
  return (
    slide.media === null &&
    slide.headline === null &&
    slide.description === null &&
    slide.ctaHref === null
  );
}
