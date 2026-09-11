import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import type { SlideMedia } from "../../types";
import { isLottie, supportsWebGL } from "../../lib/media";
import FittedImage from "../FittedImage";

/* Heavy renderers are split out of the main bundle. A visitor who never
   meets a 3D model or a Lottie file never downloads three.js or lottie-web. */
const ModelViewer = lazy(() => import("./ModelViewer"));
const LottiePlayer = lazy(() => import("./LottiePlayer"));

interface MediaFrameProps {
  media: SlideMedia;
  /** How the media fills its box. */
  fit?: "cover" | "contain";
  /** Skip the wait-until-near-viewport step. Use for the hero only. */
  eager?: boolean;
  className?: string;
  /** Rendered when the media cannot be shown at all. */
  fallback?: React.ReactNode;
  /**
   * Frame width ÷ height. When given, stills are sized by the subject in the
   * picture rather than by the file's canvas, so every product occupies the
   * same display area. See src/lib/contentFit.ts.
   */
  frameAspect?: number;
}

/** Distance ahead of the viewport at which heavy media starts loading. */
const PRELOAD_MARGIN = "400px";

/**
 * Renders one piece of media with the right technique for its kind.
 *
 * Deliberately not "everything is an <img> with a different src": a video
 * needs playback attributes, a Lottie needs a player, and a GLB needs a WebGL
 * canvas. Each gets its own renderer, and every one of them can fail without
 * taking the carousel down with it.
 */
export default function MediaFrame({
  media,
  fit = "contain",
  eager = false,
  className = "",
  fallback,
  frameAspect,
}: MediaFrameProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(eager);
  const [failed, setFailed] = useState(false);

  /* Wait until the media is nearly on screen before mounting anything
     expensive. Images are cheap enough to hand straight to the browser's own
     lazy loading, but a model or a video is not. */
  useEffect(() => {
    if (eager || near) return;
    const host = hostRef.current;
    if (!host) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: PRELOAD_MARGIN }
    );
    io.observe(host);
    return () => io.disconnect();
  }, [eager, near]);

  const onError = useCallback(() => setFailed(true), []);

  const alt = media.alt ?? "";

  /* ---- the graceful fallback, used by every kind ---- */
  const renderFallback = () => {
    if (media.poster) {
      return (
        <img
          className="media-el"
          style={{ objectFit: fit }}
          src={media.poster}
          alt={alt}
        />
      );
    }
    if (fallback) return <>{fallback}</>;
    return (
      <div className="media-state media-state-error" role="img" aria-label={alt}>
        <span className="media-state-text">
          Media unavailable
          <span className="media-state-sub">
            This file couldn't be displayed on your device.
          </span>
        </span>
      </div>
    );
  };

  const body = () => {
    if (failed) return renderFallback();

    switch (media.kind) {
      /* ---------- images ---------- */
      case "image":
        if (frameAspect) {
          return (
            <FittedImage
              src={media.src}
              alt={alt}
              frameAspect={frameAspect}
              eager={eager}
              onError={onError}
            />
          );
        }
        return (
          <img
            className="media-el"
            style={{ objectFit: fit }}
            src={media.src}
            alt={alt}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
            onError={onError}
          />
        );

      /* ---------- video ---------- */
      case "video":
        if (!near) return <div className="media-placeholder" aria-hidden="true" />;
        return (
          <video
            className="media-el"
            style={{ objectFit: fit }}
            src={media.src}
            poster={media.poster ?? undefined}
            aria-label={alt || undefined}
            autoPlay
            muted
            loop={media.loop ?? true}
            playsInline
            // Only fetch the first frames until it is actually on screen.
            preload={eager ? "auto" : "metadata"}
            onError={onError}
          />
        );

      /* ---------- animation ---------- */
      case "animation":
        if (!near) return <div className="media-placeholder" aria-hidden="true" />;
        if (isLottie(media)) {
          return (
            <Suspense fallback={<MediaLoading label="Loading animation…" />}>
              <LottiePlayer
                src={media.src}
                loop={media.loop ?? true}
                alt={alt || "Animation"}
                onError={onError}
              />
            </Suspense>
          );
        }
        // Animated GIF / APNG / animated WebP: an <img> plays these natively.
        if (frameAspect) {
          return (
            <FittedImage
              src={media.src}
              alt={alt}
              frameAspect={frameAspect}
              onError={onError}
            />
          );
        }
        return (
          <img
            className="media-el"
            style={{ objectFit: fit }}
            src={media.src}
            alt={alt}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={onError}
          />
        );

      /* ---------- 3D model ---------- */
      case "model3d":
        if (!near) return <div className="media-placeholder" aria-hidden="true" />;
        // No WebGL (old device, hardware acceleration off) — show the poster
        // rather than an empty black box.
        if (!supportsWebGL()) return renderFallback();
        return (
          <Suspense fallback={<MediaLoading label="Loading 3D model…" />}>
            <ModelViewer
              src={media.src}
              poster={media.poster}
              alt={alt || "3D model"}
              autoRotate={media.autoRotate ?? true}
              interactive={media.interactive ?? true}
              onError={onError}
            />
          </Suspense>
        );

      default:
        return renderFallback();
    }
  };

  return (
    <div ref={hostRef} className={`media-frame ${className}`.trim()}>
      {body()}
    </div>
  );
}

function MediaLoading({ label }: { label: string }) {
  return (
    <div className="media-state" role="status">
      <span className="media-spinner" aria-hidden="true" />
      <span className="media-state-text">{label}</span>
    </div>
  );
}
