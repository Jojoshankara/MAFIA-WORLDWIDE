import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatPrice, useStore } from "../store/useStore";
import GarmentSwatch from "./GarmentSwatch";
import MediaFrame from "./media/MediaFrame";
import { resolveSlide } from "../lib/slides";
import { slideMedia } from "../lib/media";
import { parseAspect } from "../lib/contentFit";
import {
  CAROUSEL_EDGE_PX,
  MOBILE_ITEM_VW,
  MOBILE_MAX_ITEM_PX,
  safeCarousel,
} from "../config/hero";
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

/**
 * The item's real width, as a CSS expression.
 *
 * This is the fix for the original bug: width used to be `100% / perView`,
 * which meant the owner's Item width setting had no effect at all — items
 * simply grew to fill whatever space was going. Now the configured width is
 * the target, and every other term is a ceiling it is measured against:
 *
 *   - maxItemWidth   the owner's own cap
 *   - 78vw / 300px   phone ceilings, so a desktop size can never ship to mobile
 *   - the fit term   perView items plus their gaps must fit the screen
 *
 * Built from px and vw only, never percentages: a percentage inside
 * `flex-basis` resolves against the flex container, so the same expression
 * would mean different things in different places. Absolute and viewport
 * units mean one thing everywhere, which keeps this a single source of truth
 * for the item's width — evaluated by CSS, with no measurement in JavaScript
 * and nothing to recompute on resize.
 */
function itemWidthExpression(
  cfg: CarouselSettings,
  bp: Breakpoint,
  perView: number
): string {
  const caps = [`${cfg.itemWidth}px`, `${cfg.maxItemWidth}px`];
  if (bp === "mobile") {
    caps.push(`${MOBILE_ITEM_VW}vw`, `${MOBILE_MAX_ITEM_PX}px`);
  }
  const gaps = cfg.gap * (perView - 1);
  caps.push(`calc((100vw - ${CAROUSEL_EDGE_PX + gaps}px) / ${perView})`);
  return `min(${caps.join(", ")})`;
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
  /** Whether the row has run out of travel. Only surfaced when looping off. */
  const [scrolledToStart, setAtStart] = useState(true);
  const [scrolledToEnd, setAtEnd] = useState(false);
  const [paused, setPaused] = useState(false);
  const [bp, setBp] = useState<Breakpoint>(currentBreakpoint);
  const [reducedMotion, setReducedMotion] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  /* --- responsive: pick a per-breakpoint item count, don't just shrink ---
     Driven by media queries rather than a resize listener. `resize` fires on
     every pixel of a window drag and re-rendered the carousel each time;
     these fire once, when a breakpoint is actually crossed. They are also
     the same thresholds the stylesheet uses, so JS and CSS cannot disagree
     about which layout is in force. */
  useEffect(() => {
    const mobile = window.matchMedia(`(max-width: ${MOBILE_MAX}px)`);
    const tablet = window.matchMedia(`(max-width: ${TABLET_MAX}px)`);
    const apply = () =>
      setBp(mobile.matches ? "mobile" : tablet.matches ? "tablet" : "desktop");
    apply();
    mobile.addEventListener("change", apply);
    tablet.addEventListener("change", apply);
    /* `resize` as well as the queries, because not every environment fires a
       media-query change — a device-emulating preview being the obvious one.
       It costs nothing: `apply` sets the same string it already holds, and
       React drops a state update that does not change the value, so a resize
       storm still causes no re-render unless a breakpoint is really crossed. */
    window.addEventListener("resize", apply);
    return () => {
      mobile.removeEventListener("change", apply);
      tablet.removeEventListener("change", apply);
      window.removeEventListener("resize", apply);
    };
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

  /* --- movement ---
     The track is scrolled natively rather than transformed. That is what
     gives real touch behaviour — momentum, rubber-banding, the lot — for
     free on iOS, and it removes a whole class of bug: a transform has to be
     told how far one item is, and any disagreement between that figure and
     the width the layout actually used shows up as creeping misalignment.
     Here the browser moves the same boxes it laid out, so they cannot
     disagree. `scroll-snap` lands each item flush. */

  /**
   * Scroll to a position, and make sure it actually happened.
   *
   * A smooth scroll is a request, not a guarantee: some engines and embedded
   * webviews accept the call and never move, which leaves the arrows looking
   * broken. So the target is requested normally — honouring the container's
   * CSS `scroll-behavior`, and with it the visitor's reduced-motion setting —
   * and then checked two frames later. Two frames is enough for a real smooth
   * scroll to have started moving; if nothing has, the scroll is completed
   * instantly instead. Costs nothing when smooth scrolling works.
   */
  const scrollToX = useCallback((vp: HTMLDivElement, left: number) => {
    const from = vp.scrollLeft;
    const max = vp.scrollWidth - vp.clientWidth;
    const target = Math.min(Math.max(left, 0), max);
    vp.scrollTo({ left: target });
    /* Checked on a timer rather than an animation frame: frames stop
       entirely while a tab is in the background, which is exactly when a
       smooth scroll also refuses to run — so a frame-based check would
       never fire in the one case it exists to catch. */
    window.setTimeout(() => {
      if (Math.abs(vp.scrollLeft - from) < 1 && Math.abs(target - from) >= 1) {
        vp.scrollTo({ left: target, behavior: "instant" as ScrollBehavior });
      }
    }, 60);
  }, []);

  /** One item plus its gap, read from the DOM at the moment it is needed. */
  const stride = useCallback(() => {
    const vp = viewportRef.current;
    const first = vp?.querySelector<HTMLElement>(".carousel-slide");
    if (!vp || !first) return 0;
    return first.getBoundingClientRect().width + cfg.gap;
  }, [cfg.gap]);

  const scrollByItems = useCallback(
    (dir: -1 | 1) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const distance = stride() * cfg.itemsPerMove * dir;
      const max = vp.scrollWidth - vp.clientWidth;

      /* No `behavior` here on purpose. Passing "smooth" hands the browser a
         request it is free to ignore — and when it does, the arrow silently
         does nothing at all. Omitting it defers to the container's CSS
         `scroll-behavior`, so the worst case is a scroll that lands instantly
         instead of gliding, never one that fails to happen. Reduced motion is
         handled in the stylesheet alongside it. */
      if (cfg.loop) {
        // Wrap rather than stop, so the arrows never run out.
        if (dir > 0 && vp.scrollLeft >= max - 2) {
          scrollToX(vp, 0);
          return;
        }
        if (dir < 0 && vp.scrollLeft <= 2) {
          scrollToX(vp, max);
          return;
        }
      }
      scrollToX(vp, vp.scrollLeft + distance);
    },
    [stride, scrollToX, cfg.itemsPerMove, cfg.loop]
  );

  const next = useCallback(() => scrollByItems(1), [scrollByItems]);
  const prev = useCallback(() => scrollByItems(-1), [scrollByItems]);

  const goTo = useCallback(
    (n: number) => {
      const vp = viewportRef.current;
      if (!vp) return;
      scrollToX(vp, stride() * n);
    },
    [stride, scrollToX]
  );

  /* --- auto-play --- */
  useEffect(() => {
    if (!cfg.autoPlay || paused || reducedMotion || count <= perView) return;
    timerRef.current = window.setTimeout(() => {
      const vp = viewportRef.current;
      const forward = cfg.direction !== "reverse";
      if (!cfg.loop && vp) {
        // Not looping: run to the end, then start again from the top rather
        // than sitting still forever.
        const max = vp.scrollWidth - vp.clientWidth;
        if (forward && vp.scrollLeft >= max - 2) {
          scrollToX(vp, 0);
          return;
        }
        if (!forward && vp.scrollLeft <= 2) {
          scrollToX(vp, max);
          return;
        }
      }
      scrollByItems(forward ? 1 : -1);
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
    scrollByItems,
    scrollToX,
  ]);

  /* Re-snap after the item size changes.
     A scroll position is a number of pixels, not a number of items — so when
     the items get wider (a phone rotating, the owner moving a slider) the old
     offset strands the row part-way through an item. Realigning to the
     current index keeps the row flush. Instant, not smooth: this is a
     correction, not a movement the visitor asked for. */
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const step = stride();
    if (step <= 0) return;
    vp.scrollTo({ left: index * step, behavior: "instant" as ScrollBehavior });
    // Deliberately not depending on `index`: this fires when the layout
    // changes, not every time the visitor moves along the row.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBp, perView, cfg.itemWidth, cfg.maxItemWidth, cfg.gap, stride]);

  /* Which item is at the left edge, derived from the scroll position.
     Read inside rAF so a flick does not trigger a render per frame. */
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    /* Throttled by replacing the pending frame rather than by latching a
       "busy" flag. A flag has to be cleared by the callback that set it, so
       if that callback never runs — a background tab drops animation frames
       entirely — the flag stays set and the listener goes deaf for good,
       including after the tab comes back. Cancelling and re-requesting has
       no such state to get stuck in. */
    let frame = 0;
    const read = () => {
      frame = 0;
      const step = stride();
      if (step > 0) setIndex(Math.round(vp.scrollLeft / step));
      setAtStart(vp.scrollLeft <= 2);
      setAtEnd(vp.scrollLeft >= vp.scrollWidth - vp.clientWidth - 2);
    };
    const onScroll = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    read();
    vp.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      vp.removeEventListener("scroll", onScroll);
    };
  }, [stride, count, perView]);

  if (count === 0) return null;

  /* --- sizing --- */
  const gap = cfg.gap;
  const itemW = itemWidthExpression(cfg, activeBp, perView);
  const hasAspect = cfg.aspectRatio !== "auto";
  /* The frame's width ÷ height. Photos are sized by the garment in them
     against this, so every product occupies the same display area whatever
     its source file happens to look like. */
  const frameAspect = hasAspect
    ? parseAspect(cfg.aspectRatio, cfg.itemWidth / cfg.itemHeight)
    : cfg.itemWidth / cfg.itemHeight;
  /* With looping on, the arrows always have somewhere to go. */
  const atStart = !cfg.loop && scrolledToStart;
  const atEnd = !cfg.loop && scrolledToEnd;

  /* On desktop and tablet the viewport is narrowed to exactly the items it
     shows, then centred — that is what gives the row breathing room instead
     of stretching to fill the page. On a phone it stays full width so the
     next item peeks in and shows the row can be swiped. */
  const viewportMax =
    activeBp === "mobile"
      ? undefined
      : `calc(${perView} * ${itemW} + ${gap * (perView - 1)}px + 2 * var(--car-pad))`;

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
          "--car-item-w": itemW,
          "--car-item-h": `${cfg.itemHeight}px`,
          "--car-aspect": hasAspect ? cfg.aspectRatio : "auto",
          "--car-transition": `${reducedMotion ? 0 : cfg.transitionMs}ms`,
        } as React.CSSProperties
      }
    >
      <div
        className="carousel-viewport"
        ref={viewportRef}
        style={viewportMax ? { maxWidth: viewportMax } : undefined}
      >
        <div className="carousel-track">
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
                /* Width comes from the one custom property; no competing
                   max-width, because every ceiling is already folded into it. */
                style={{ width: "var(--car-item-w)" }}
              >
                <div
                  className={`carousel-media${hasAspect ? " has-aspect" : ""}`}
                >
                  {media ? (
                    <MediaFrame
                      media={{ ...media, alt: media.alt ?? r.headline }}
                      fit="contain"
                      frameAspect={frameAspect}
                      fallback={
                        product ? (
                          <GarmentSwatch
                            product={product}
                            size="hero"
                            frameAspect={frameAspect}
                          />
                        ) : undefined
                      }
                    />
                  ) : product ? (
                    <GarmentSwatch
                      product={product}
                      size="hero"
                      frameAspect={frameAspect}
                    />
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
