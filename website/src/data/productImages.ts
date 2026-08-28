/**
 * Every product photo available in `public/products/`.
 * Regenerate after adding files:  npm run images
 */
export const PRODUCT_IMAGES: string[] = [
  "/products/creed-chrome-tee-black.jpg",
  "/products/creed-stack-tee-black.jpg",
  "/products/creed-stack-tee-white.jpg",
  "/products/crop-black-back.jpg",
  "/products/crop-black-front.jpg",
  "/products/crop-white-back.jpg",
  "/products/crown-trucker-black.jpg",
  "/products/crown-trucker-brown.jpg",
  "/products/denim-shorts-back.jpg",
  "/products/denim-shorts-front.jpg",
  "/products/est2023-tee-black.jpg",
  "/products/est2023-tee-white.jpg",
  "/products/family-tee-black-back.jpg",
  "/products/family-tee-black-front.jpg",
  "/products/family-tee-brown-back.jpg",
  "/products/family-tee-brown-front.jpg",
  "/products/family-tee-cream-back.jpg",
  "/products/family-tee-cream-front.jpg",
  "/products/family-tee-white-back.jpg",
  "/products/family-tee-white-front.jpg",
  "/products/family-trucker-black.jpg",
  "/products/family-trucker-brown.jpg",
  "/products/graffiti-tee-black.jpg",
  "/products/graffiti-tee-white.jpg",
  "/products/him-crop-black.jpg",
  "/products/him-crop-white.jpg",
  "/products/hoodie-blue-back.jpg",
  "/products/hoodie-blue-front.jpg",
  "/products/hoodie-pink-back.jpg",
  "/products/hoodie-pink-front.jpg",
  "/products/hoodie-white-back.jpg",
  "/products/hoodie-white-front.jpg",
  "/products/loyalty-tee-white-back.jpg",
  "/products/loyalty-tee-white-front.jpg",
  "/products/loyalty-trucker-pink.jpg",
  "/products/mask-tee-black.jpg",
  "/products/mask-tee-white.jpg",
  "/products/members-work-shirt-olive.jpg",
  "/products/polo-black-back.jpg",
  "/products/polo-black-front.jpg",
  "/products/polo-navy-back.jpg",
  "/products/polo-navy-front.jpg",
  "/products/ready-tee-black.jpg",
  "/products/ready-tee-white.jpg",
  "/products/sweatpants-black.jpg",
  "/products/sweatpants-blue.jpg",
  "/products/sweatpants-pink.jpg",
  "/products/sweatpants-white.jpg",
  "/products/torn-tee-black.jpg",
  "/products/torn-tee-white.jpg",
];

/** Group photos by the piece they belong to, for the admin picker. */
export function groupImages(): Record<string, string[]> {
  const groups: Record<string, string[]> = {};
  for (const path of PRODUCT_IMAGES) {
    const base = path.split("/").pop()!.replace(/\.jpg$/, "");
    const key = base.replace(/-(front|back)$/, "");
    (groups[key] ??= []).push(path);
  }
  return groups;
}
