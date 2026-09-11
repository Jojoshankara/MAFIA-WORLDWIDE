import { useEffect, useState } from "react";
import {
  cachedContent,
  fitStyle,
  measureContent,
  type ContentBox,
} from "../lib/contentFit";

/* ============================================================
   FITTED IMAGE
   A product photo sized by the garment in it rather than by the
   file it arrived in. See src/lib/contentFit.ts for why.
   ============================================================ */

interface FittedImageProps {
  src: string;
  alt?: string;
  /** Frame width ÷ height. Lets the placement be pure percentages. */
  frameAspect: number;
  className?: string;
  eager?: boolean;
  onError?: () => void;
}

export default function FittedImage({
  src,
  alt = "",
  frameAspect,
  className = "",
  eager = false,
  onError,
}: FittedImageProps) {
  /* A measurement already taken is used on the first render, so a photo the
     visitor has seen before never flashes at the wrong size. */
  const [box, setBox] = useState<ContentBox | null>(
    () => cachedContent(src) ?? null
  );

  useEffect(() => {
    if (cachedContent(src) !== undefined) {
      setBox(cachedContent(src) ?? null);
      return;
    }
    let live = true;
    measureContent(src).then((result) => {
      if (live) setBox(result);
    });
    return () => {
      live = false;
    };
  }, [src]);

  /* Until the measurement lands — and for anything unmeasurable, such as a
     photo with no transparency — this is an ordinary contained image. */
  const style = box
    ? { position: "absolute" as const, ...fitStyle(box, frameAspect) }
    : undefined;

  return (
    <img
      className={`fitted-image${box ? " measured" : ""} ${className}`.trim()}
      src={src}
      alt={alt}
      style={style}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={onError}
    />
  );
}
