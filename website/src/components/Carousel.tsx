import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatPrice, useStore } from "../store/useStore";
import GarmentSwatch from "./GarmentSwatch";
import MediaFrame from "./media/MediaFrame";
import { resolveSlide } from "../lib/slides";
import { slideMedia } from "../lib/media";
import { safeCarousel } from "../config/hero";
import type { CarouselSettings } from "../types";
import "./Carousel.css";

/* ============================================================
   SLIDE CAROUSEL
   Driven by the owner-managed `slides` collection and the
   owner-managed carousel settings (Admin → Carousel → Settings),
   so size, movement and arrows are all controlled from one place.
   Every item renders through MediaFrame, so a slide may hold an
   image, a video, an animation or a 3D model.
   ============================================================ */

/** Viewport widths at which the visible-item count changes. */
const TABLET_MAX = 1024;
const MOBILE_MAX = 640;

export type Breakpoint = "desktop" | "tablet" | "mobile";

interface CarouselProps {
  /**
   * Render with these settings instead of the live ones. Used by the owner
   * panel to preview an unapplied draft; the public site never passes it.
   */
  settings?: CarouselSettings;
  /**
   * Lay out for this breakpoint regardless of the real viewport, so the
   * preview can show the phone layout on a desktop screen.
   */
  forceBreakpoint?: Breakpoint;
}

function currentBreakpoint(): Breakpoint {
  if (typeof window === "undefined") return "desktop";
  if (window.innerWidth <= MOBILE_MAX) return "mobile";
  if (window.innerWidth <= TABLET_MAX) return "tablet";
  return "desktop";
}

export default function Carousel({ settings, forceBreakpoint }: CarouselProps = {}) {
  const slides = useStore((s) => s.slides);
  const catalog = useStore((s) => s.catalog);
  const liveSettings = useStore((s) => s.settings.carousel);
  const rawSettings = settings ?? liveSettings;
  const navigate = useNavigate();

  // Clamped on read as well as on write, so a settings object restored from
  // an old backup can't put an unusable value into an inline style.
  const cfg = useMemo(() => safeCarousel(rawSettings), [rawSettings]);

  const visible = useMemo(() => slides.filter((s) => s.visible), [slides]);
  const count = visible.length;

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [bp, setBp] = useState<Breakpoint>(currentBreakpoint);
  const [reducedMotion, setReducedMotion] = useState(false);
  const timerRef = useRef<number | null>(null);

  /* --- responsive: pick a per-breakpoint item count, don't just shrink --- */
  useEffect(() => {
    const onResize = () => setBp(currentBreakpoint());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const activeBp = forceBreakpoint ?? bp;
  const perView = Math.min(
    activeBp === "mobile"
      ? cfg.visibleMobile
      : activeBp === "tablet"
      ? cfg.visibleTablet
      : cfg.visibleDesktop,
    Math.max(count, 1)
  );

  /** Furthest index that still fills the viewport when not looping. */
  const maxIndex = Math.max(0, count - perView);

  /* Keep the index in range when slides are hidden or the viewport changes. */
  useEffect(() => {
    setIndex((i) => (count === 0 ? 0 : Math.min(i, cfg.loop ? count - 1 : maxIndex)));
  }, [count, maxIndex, cfg.loop]);

  const step = cfg.itemsPerMove;

  const goTo = useCallback(
    (n: number) => {
      if (count === 0) return;
      setIndex(
        cfg.loop
          ? ((n % count) + count) % count // wraps both directions
          : Math.min(Math.max(n, 0), maxIndex) // stops hard at both ends
      );
    },
    [count, cfg.loop, maxIndex]
  );

  const next = useCallback(() => goTo(index + step), [goTo, index, step]);
  const prev = useCallback(() => goTo(index - step), [goTo, index, step]);

  /** With looping off, the arrows genuinely run out — say so. */
  const atStart = !cfg.loop && index <= 0;
  const atEnd = !cfg.loop && index >= maxIndex;

  /* --- auto-play --- */
  useEffect(() => {
    if (!cfg.autoPlay || paused || reducedMotion || count <= perView) return;
    timerRef.current = window.setTimeout(() => {
      setIndex((i) => {
        const target = cfg.direction === "reverse" ? i - step : i + step;
        if (cfg.loop) return ((target % count) + count) % count;
        // Not looping: run to the end, then start again from the top rather
        // than sitting still forever.
        if (target > maxIndex) return 0;
        if (target < 0) return maxIndex;
        return target;
      });
    }, cfg.autoPlayMs);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [
    cfg.autoPlay,
    cfg.autoPlayMs,
    cfg.direction,
    cfg.loop,
    paused,
    reducedMotion,
    count,
    perView,
    index,
    step,
    maxIndex,
  ]);

  /* Pause while the tab is hidden so slides do not race on return. */
  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      next();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      prev();
    }
  };

  if (count === 0) return null;

  /* --- sizing ---
     Item width is expressed as a share of the viewport so `perView` items
     plus their gaps always add up to exactly 100%, whatever the admin typed
     for itemWidth. itemWidth then acts as the ceiling on a wide screen. */
  const gap = cfg.gap;
  const itemBasis = `calc((100% - ${gap * (perView - 1)}px) / ${perView})`;
  const trackShift = `calc(-${index} * (${itemBasis} + ${gap}px))`;

  const aspect = cfg.aspectRatio !== "auto" ? cfg.aspectRatio : undefined;

  return (
    <section
      className="carousel"
      aria-roledescription="carousel"
      aria-label="Featured looks"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={onKeyDown}
      tabIndex={0}
      style={
        {
          "--car-gap": `${gap}px`,
          "--car-item-max": `${cfg.maxItemWidth}px`,
          "--car-item-h": `${cfg.itemHeight}px`,
          "--car-transition": `${reducedMotion ? 0 : cfg.transitionMs}ms`,
        } as React.CSSProperties
      }
    >
      <div className="carousel-viewport">
        <div
          className="carousel-track"
          style={{ transform: `translate3d(${trackShift}, 0, 0)` }}
        >
          {visible.map((slide, i) => {
            const r = resolveSlide(slide, catalog);
            const product = r.product;
            const media = slideMedia(slide);
            // Items outside the visible window are not focus targets.
            const inView = cfg.loop
              ? true
              : i >= index && i < index + perView;

            return (
              <article
                className="carousel-slide"
                key={slide.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${count}: ${r.headline}`}
                style={{
                  flexBasis: itemBasis,
                  maxWidth: `var(--car-item-max)`,
                }}
              >
                <div
                  className="carousel-media"
                  style={aspect ? { aspectRatio: aspect } : undefined}
                >
                  {media ? (
                    <MediaFrame
                      media={{ ...media, alt: media.alt ?? r.headline }}
                      fit="contain"
                      fallback={
                        product ? (
                          <GarmentSwatch product={product} size="hero" />
                        ) : undefined
                      }
                    />
                  ) : product ? (
                    <GarmentSwatch product={product} size="hero" />
                  ) : (
                    <span className="carousel-fallback">{r.headline}</span>
                  )}

                  {/* Overlaid so a 3D model underneath keeps its own drag
                      handling — only this strip navigates. */}
                  <button
                    className="carousel-open"
                    onClick={() => navigate(r.ctaHref)}
                    tabIndex={inView ? 0 : -1}
                    aria-label={`Open ${r.headline}`}
                  >
                    <span aria-hidden="true">View</span>
                  </button>
                </div>

                <div className="carousel-copy">
                  <h3 className="carousel-headline">{r.headline}</h3>
                  {product && (
                    <p className="carousel-price">{formatPrice(product.price)}</p>
                  )}
                  <button
                    className="carousel-cta"
                    onClick={() => navigate(r.ctaHref)}
                    tabIndex={inView ? 0 : -1}
                  >
                    {r.ctaLabel}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Arrows sit outside the viewport box so they never cover an item. */}
      {cfg.showArrows && count > perView && (
        <div className="carousel-nav">
          <button
            className="carousel-arrow prev"
            onClick={prev}
            disabled={atStart}
            aria-label="Previous slides"
            aria-disabled={atStart}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <span className="carousel-position" aria-hidden="true">
            {Math.min(index + 1, count)} / {count}
          </span>
          <button
            className="carousel-arrow next"
            onClick={next}
            disabled={atEnd}
            aria-label="Next slides"
            aria-disabled={atEnd}
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
      )}

      {cfg.showDots && count > perView && (
        <div className="carousel-dots" role="tablist" aria-label="Choose slide">
          {visible.map((slide, i) => (
            <button
              key={slide.id}
              role="tab"
              className={`carousel-dot${i === index ? " active" : ""}`}
              aria-selected={i === index}
              aria-label={`Go to ${resolveSlide(slide, catalog).headline}`}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}

      <span className="sr-only" aria-live="polite">
        Showing {Math.min(index + 1, count)} to{" "}
        {Math.min(index + perView, count)} of {count}
        {paused ? ", paused" : ""}
        {atEnd ? ", end of list" : ""}
        {atStart ? ", start of list" : ""}
      </span>
    </section>
  );
}
