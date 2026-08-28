/**
 * Every product photo available in `public/products/`.
 * Transparent WebP cutouts. Regenerate after adding files: npm run images
 */
export const PRODUCT_IMAGES: string[] = [
  "/products/creed-chrome-tee-black.webp",
  "/products/creed-stack-tee-black.webp",
  "/products/creed-stack-tee-white.webp",
  "/products/crop-black-back.webp",
  "/products/crop-black-front.webp",
  "/products/crop-white-back.webp",
  "/products/crown-trucker-black.webp",
  "/products/crown-trucker-brown.webp",
  "/products/denim-shorts-back.webp",
  "/products/denim-shorts-front.webp",
  "/products/est2023-tee-black.webp",
  "/products/est2023-tee-white.webp",
  "/products/family-tee-black-back.webp",
  "/products/family-tee-black-front.webp",
  "/products/family-tee-brown-back.webp",
  "/products/family-tee-brown-front.webp",
  "/products/family-tee-cream-back.webp",
  "/products/family-tee-cream-front.webp",
  "/products/family-tee-white-back.webp",
  "/products/family-tee-white-front.webp",
  "/products/family-trucker-black.webp",
  "/products/family-trucker-brown.webp",
  "/products/graffiti-tee-black.webp",
  "/products/graffiti-tee-white.webp",
  "/products/him-crop-black.webp",
  "/products/him-crop-white.webp",
  "/products/hoodie-blue-back.webp",
  "/products/hoodie-blue-front.webp",
  "/products/hoodie-pink-back.webp",
  "/products/hoodie-pink-front.webp",
  "/products/hoodie-white-back.webp",
  "/products/hoodie-white-front.webp",
  "/products/loyalty-tee-white-back.webp",
  "/products/loyalty-tee-white-front.webp",
  "/products/loyalty-trucker-pink.webp",
  "/products/mask-tee-black.webp",
  "/products/mask-tee-white.webp",
  "/products/members-work-shirt-olive.webp",
  "/products/polo-black-back.webp",
  "/products/polo-black-front.webp",
  "/products/polo-navy-back.webp",
  "/products/polo-navy-front.webp",
  "/products/ready-tee-black.webp",
  "/products/ready-tee-white.webp",
  "/products/sweatpants-black.webp",
  "/products/sweatpants-blue.webp",
  "/products/sweatpants-pink.webp",
  "/products/sweatpants-white.webp",
  "/products/torn-tee-black.webp",
  "/products/torn-tee-white.webp",
];

/** Group photos by the piece they belong to, for the admin picker. */
export function groupImages(): Record<string, string[]> {
  const groups: Record<string, string[]> = {};
  for (const path of PRODUCT_IMAGES) {
    const base = path.split("/").pop()!.replace(/\.webp$/, "");
    const key = base.replace(/-(front|back)$/, "");
    (groups[key] ??= []).push(path);
  }
  return groups;
}
