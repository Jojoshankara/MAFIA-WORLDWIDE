import type { CSSProperties } from "react";
import { useStore } from "../store/useStore";
import type { ImageAdjust } from "../types";
import FittedImage from "./FittedImage";

export const NO_ADJUST: ImageAdjust = { scale: 1, x: 0, y: 0 };

export function adjustStyle(a?: ImageAdjust): CSSProperties | undefined {
  if (!a) return undefined;
  if (a.scale === 1 && a.x === 0 && a.y === 0) return undefined;
  return {
    transform: `translate(${a.x}%, ${a.y}%) scale(${a.scale})`,
    transformOrigin: "center center",
  };
}

/**
 * A product photo with the owner's size/position tweak applied.
 * Pass `adjust` to preview an unsaved value; otherwise it reads the saved one.
 */
export default function ProductImage({
  src,
  alt = "",
  className,
  adjust,
  frameAspect,
  style,
  eager = false,
}: {
  src: string;
  alt?: string;
  className?: string;
  adjust?: ImageAdjust;
  /** Extra placement, e.g. a focal point set by the owner. Merged over
      the saved tweak rather than replacing it. */
  style?: CSSProperties;
  /** Fetch immediately instead of waiting for the viewport. Only the
      frame a page opens on should ask for this. */
  eager?: boolean;
  /**
   * When set, the photo is sized by the garment in it rather than by its own
   * canvas, so products sit at a consistent scale beside one another. Only
   * the carousel asks for this; everywhere else keeps its existing sizing.
   */
  frameAspect?: number;
}) {
  const saved = useStore((s) => s.settings.imageAdjust?.[src]);
  const a = adjust ?? saved;

  // The owner's own size/position tweak wins: if they have nudged this photo
  // by hand, honour that rather than overriding it with an automatic fit.
  if (frameAspect && !a) {
    return (
      <FittedImage
        src={src}
        alt={alt}
        frameAspect={frameAspect}
        className={className}
      />
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      style={{ ...adjustStyle(a), ...style }}
    />
  );
}
