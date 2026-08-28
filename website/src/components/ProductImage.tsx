import type { CSSProperties } from "react";
import { useStore } from "../store/useStore";
import type { ImageAdjust } from "../types";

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
}: {
  src: string;
  alt?: string;
  className?: string;
  adjust?: ImageAdjust;
}) {
  const saved = useStore((s) => s.settings.imageAdjust?.[src]);
  const a = adjust ?? saved;
  return <img src={src} alt={alt} className={className} style={adjustStyle(a)} />;
}
