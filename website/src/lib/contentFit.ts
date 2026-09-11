/* ============================================================
   CONTENT FIT
   Sizes a product by the garment in the picture, not by the
   picture's canvas.

   `object-fit: contain` fits the *file* to the frame. Every
   product photo here is a 1000x1000 square, so contain gives
   them all the same scale — which means how big a garment looks
   is decided entirely by how much empty space happens to sit
   around it in the shot. Measured across the catalogue, that put
   a 1.9x spread between the largest and smallest garment.

   Measuring where the opaque pixels actually are, and fitting
   *those* to a target box, makes every product occupy the same
   display area whatever its source file looks like. It also
   applies to anything uploaded later, with no per-product work.
   ============================================================ */

/** Where the opaque content sits, as fractions of the image's own size. */
export interface ContentBox {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Natural pixel size, needed to turn fractions back into a scale. */
  naturalW: number;
  naturalH: number;
}

/**
 * Share of the frame a garment may occupy.
 *
 * Chosen to match the generated garment swatch, which is the one thing in the
 * carousel that was already consistent: its fixed 200x210 viewBox draws at 84%
 * of the frame's width. Photographs now land in the same box.
 */
export const CONTENT_FIT_W = 0.84;
export const CONTENT_FIT_H = 0.8;

/** Alpha below this counts as empty, so scanning artefacts cannot widen the box. */
const ALPHA_FLOOR = 24;
/** The bbox is a coarse measurement; a small raster is ample and quick. */
const SAMPLE_MAX = 96;

const cache = new Map<string, ContentBox | null>();
const inFlight = new Map<string, Promise<ContentBox | null>>();

/** A measurement already taken, if there is one. Never triggers work. */
export function cachedContent(src: string): ContentBox | null | undefined {
  return cache.get(src);
}

/**
 * Find the opaque bounds of an image. Resolves to null when the image cannot
 * be read — a cross-origin file taints the canvas, and a decode can simply
 * fail — in which case the caller should fall back to ordinary `contain`.
 */
export function measureContent(src: string): Promise<ContentBox | null> {
  const done = cache.get(src);
  if (done !== undefined) return Promise.resolve(done);

  const running = inFlight.get(src);
  if (running) return running;

  const job = new Promise<ContentBox | null>((resolve) => {
    const img = new Image();
    // Same-origin assets and data URLs are readable; this lets a correctly
    // configured remote host be readable too rather than tainting the canvas.
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    img.onload = () => {
      try {
        const { naturalWidth: nw, naturalHeight: nh } = img;
        if (!nw || !nh) return resolve(null);

        const scale = Math.min(1, SAMPLE_MAX / Math.max(nw, nh));
        const w = Math.max(1, Math.round(nw * scale));
        const h = Math.max(1, Math.round(nh * scale));

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, w, h);

        const { data } = ctx.getImageData(0, 0, w, h);
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > ALPHA_FLOOR) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        // No transparency at all (a photo on a solid background) means the
        // whole frame is the subject — which `contain` already handles well.
        if (maxX < 0) return resolve(null);

        const box: ContentBox = {
          x: minX / w,
          y: minY / h,
          w: (maxX - minX + 1) / w,
          h: (maxY - minY + 1) / h,
          naturalW: nw,
          naturalH: nh,
        };
        resolve(box);
      } catch {
        // Tainted canvas, or no 2D context available.
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  }).then((box) => {
    cache.set(src, box);
    inFlight.delete(src);
    return box;
  });

  inFlight.set(src, job);
  return job;
}

/** Absolute placement, as percentages of the frame. */
export interface FitStyle {
  width: string;
  height: string;
  left: string;
  top: string;
}

/**
 * Place an image so its *content* fills the target box, centred.
 *
 * Everything is expressed as a percentage of the frame, worked out from the
 * frame's aspect ratio rather than its measured pixels — so there is nothing
 * to observe, nothing to recompute on resize, and the result holds at every
 * breakpoint and at any size the owner sets.
 */
export function fitStyle(box: ContentBox, frameAspect: number): FitStyle {
  const { x, y, w, h, naturalW: W, naturalH: H } = box;

  // Frame is 1 unit wide and 1/aspect tall.
  const targetW = CONTENT_FIT_W;
  const targetH = CONTENT_FIT_H / frameAspect;

  // Units per image pixel, so the content fits inside the target box.
  const u = Math.min(targetW / (w * W), targetH / (h * H));

  return {
    width: `${W * u * 100}%`,
    height: `${H * u * frameAspect * 100}%`,
    // Shift so the content's centre lands on the frame's centre.
    left: `${(0.5 - (x + w / 2) * W * u) * 100}%`,
    top: `${(0.5 - (y + h / 2) * H * u * frameAspect) * 100}%`,
  };
}

/** Parse an aspect-ratio setting such as "4 / 5" into width ÷ height. */
export function parseAspect(ratio: string, fallback: number): number {
  const parts = ratio.split("/");
  if (parts.length !== 2) return fallback;
  const w = Number(parts[0]);
  const h = Number(parts[1]);
  if (!Number.isFinite(w) || !Number.isFinite(h) || h === 0) return fallback;
  return w / h;
}
