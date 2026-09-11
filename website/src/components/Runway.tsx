import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatPrice, useStore } from "../store/useStore";
import GarmentSwatch from "./GarmentSwatch";
import { resolveSlide } from "../lib/slides";
import { slideMedia } from "../lib/media";
import { safeCarousel } from "../config/hero";
import type { CarouselSettings } from "../types";
import MediaFrame from "./media/MediaFrame";
import { useToast } from "./Toast";

/* ============================================================
   The looks travel in a straight line, all at the same size.
   (This replaced a perspective catwalk: with model photography the
   depth effect read well, but with product cutouts of differing
   shapes it just looked scattered.)
   ============================================================ */

/* Item size, spacing, speed and direction now come from the owner panel
   (Admin -> Carousel -> Settings). These remain fixed because they describe
   the stage itself rather than the items on it. */

/** Vertical position of the row within the 900-tall stage. */
const ROW_TOP = 150; // >>> EDIT: move the whole row up or down.

/** Horizontal centre of the stage — the point looks turn to face. */
const STAGE_MID = 720;
/** Degrees a look turns at the edge of the stage. 0 disables the 3D effect. */
const MAX_TURN = 16;  // >>> EDIT: strength of the 3D turn.
/** How far the edges recede, in pixels. */
const MAX_DEPTH = 150; // >>> EDIT: how much depth the row has.

/**
 * Cap on how many looks travel. Left generous so the whole catalog rides
 * the loop; lower it if you ever want to feature only a handful.
 */
const MAX_LOOKS = 60; // >>> EDIT: max looks in the loop.

/** Longest frame step we integrate, so a stalled tab cannot cause a jump. */
const MAX_FRAME_MS = 48;

interface RunwayProps {
  /**
   * Render with these settings instead of the live ones, so the owner can
   * preview an unapplied draft. The public site never passes it.
   */
  settings?: CarouselSettings;
}

export default function Runway({ settings: override }: RunwayProps = {}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const modelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const progRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const openIndexRef = useRef<number | null>(null);
  const coverScaleRef = useRef(1);

  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const navigate = useNavigate();
  const catalog = useStore((s) => s.catalog);
  const slides = useStore((s) => s.slides);
  const settings = useStore((s) => s.settings);
  const addToCart = useStore((s) => s.addToCart);
  const toast = useToast();

  /* Size, spacing, speed, direction and autoplay are owner-controlled. */
  const cfg = useMemo(
    () => safeCarousel(override ?? settings.carousel),
    [override, settings.carousel]
  );

  /* The rAF loop runs outside React's render cycle, so it reads the current
     settings from a ref rather than from a captured closure — otherwise the
     loop would keep animating with whatever values it started with. */
  /* Same rule as the slide carousel: a look is sized by the garment in the
     picture, not by the canvas the picture arrived on. */
  const lookAspect = cfg.runwayItemWidth / cfg.runwayItemHeight;

  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  /* A hero that moves forever with no way to stop it is exactly what the
     reduced-motion setting exists for. CSS cannot reach a rAF loop, so it
     is checked here. */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  /* The carousel is owner-managed: each visible slide walks the runway, and a
     slide may either link to a product or carry its own media and copy.
     Spacing lives in a ref because the rAF loop must read the current value. */
  const items = useMemo(
    () =>
      slides
        .filter((sl) => sl.visible)
        .slice(0, MAX_LOOKS)
        .map((sl) => resolveSlide(sl, catalog)),
    [slides, catalog]
  );

  /* --- placement: one straight row, constant size --- */
  const place = useCallback(
    (el: HTMLElement, i: number, prog: number, count: number) => {
      const { runwayItemWidth: itemWidth, gap } = cfgRef.current;
      const stride = itemWidth + gap;
      const total = count * stride;
      // Shift the wrap point fully off the left edge so the jump back to the
      // right is never visible.
      const x = ((i * stride - prog) % total + total) % total - itemWidth;

      // Every look is the same size; depth comes from turning each one to
      // face the centre and pushing the edges away from the viewer.
      const centre = x + itemWidth / 2;
      // Clamped to +/-1 so looks that are off-stage do not pile up at an
      // extreme angle. The turn stays gentle on purpose: a steep rotation
      // foreshortens the garment and it stops reading as a consistent size.
      const t = Math.max(-1, Math.min(1, (centre - STAGE_MID) / STAGE_MID));
      const turn = -t * MAX_TURN;
      const depth = -Math.abs(t) * MAX_DEPTH;

      el.style.transform =
        `translate3d(${x}px,${ROW_TOP}px,${depth}px) rotateY(${turn}deg)`;
      // Nearer looks sit in front of the ones behind them.
      el.style.zIndex = String(1000 - Math.round(Math.abs(t) * 100));
      // Shadow must be restated here: an inline filter replaces the one in
      // CSS rather than adding to it.
      el.style.filter =
        `drop-shadow(0 26px 34px rgba(0,0,0,0.42)) ` +
        `brightness(${(1 - Math.abs(t) * 0.1).toFixed(3)})`;
    },
    []
  );

  const positionDetail = useCallback((idx: number, animate: boolean) => {
    const el = modelRefs.current[idx];
    if (!el) return;
    if (!animate) {
      el.classList.remove("detail");
      void el.offsetWidth;
    } else {
      el.classList.add("detail");
    }
    const cs = coverScaleRef.current;
    const { runwayItemWidth: itemWidth, runwayItemHeight: itemHeight } =
      cfgRef.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let s = (vh * 0.78) / (itemHeight * cs);
    const maxBoxW = vw - 2 * (vw < 760 ? 30 : 300);
    if (itemWidth * s * cs > maxBoxW) s = maxBoxW / (itemWidth * cs);
    const mcy = 900 - vh / (2 * cs);
    const x = 720 - (itemWidth * s) / 2;
    const y = mcy - (itemHeight * s) / 2;
    el.style.transform =
      `translate3d(${x}px,${y}px,0) rotateY(0deg) scale(${s})`;
    el.style.zIndex = "200000";
    el.style.filter = "drop-shadow(0 30px 46px rgba(0,0,0,0.5))";
  }, []);

  /* --- stage scaling (cover) --- */
  useEffect(() => {
    const updateScale = () => {
      const scale = Math.max(
        window.innerWidth / 1440,
        window.innerHeight / 900
      );
      coverScaleRef.current = scale;
      if (stageRef.current)
        stageRef.current.style.transform = `translateX(-50%) scale(${scale})`;
      if (openIndexRef.current !== null)
        positionDetail(openIndexRef.current, false);
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [positionDetail]);

  /* --- animation loop ---
     Runs on every frame so the row can be repositioned when the owner
     changes the item size, but only *advances* when autoplay is on and the
     visitor has not asked for reduced motion. */
  useEffect(() => {
    let raf = 0;
    const frame = (now: number) => {
      if (lastTimeRef.current === null) lastTimeRef.current = now;
      const dt = Math.min(now - lastTimeRef.current, MAX_FRAME_MS);
      lastTimeRef.current = now;
      const count = modelRefs.current.length;
      const { runwayItemWidth: itemWidth, gap, speed, autoPlay, direction } =
        cfgRef.current;
      if (count > 0) {
        const total = count * (itemWidth + gap);
        const moving =
          !pausedRef.current && autoPlay && !reducedMotion && speed > 0;
        if (moving) {
          const delta = (dt / 1000) * speed * (direction === "reverse" ? -1 : 1);
          progRef.current = ((progRef.current + delta) % total + total) % total;
        }
        for (let i = 0; i < count; i++) {
          if (i === openIndexRef.current) continue;
          const el = modelRefs.current[i];
          if (el) place(el, i, progRef.current, count);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [place, reducedMotion]);

  /* --- manual navigation ---
     One arrow press nudges the row by `itemsPerMove` strides. The row is a
     continuous loop, so both directions always have somewhere to go; there
     is no start or end to run out of. */
  const nudge = useCallback((dir: -1 | 1) => {
    const count = modelRefs.current.length;
    if (count === 0) return;
    const { runwayItemWidth: itemWidth, gap, itemsPerMove } = cfgRef.current;
    const total = count * (itemWidth + gap);
    const delta = dir * itemsPerMove * (itemWidth + gap);
    progRef.current = ((progRef.current + delta) % total + total) % total;
    for (let i = 0; i < count; i++) {
      const el = modelRefs.current[i];
      if (el && i !== openIndexRef.current) {
        // Ease the jump so an arrow press reads as travel, not a cut.
        el.style.transition = `transform ${cfgRef.current.transitionMs}ms cubic-bezier(0.16,1,0.3,1)`;
        window.setTimeout(() => {
          if (el) el.style.transition = "";
        }, cfgRef.current.transitionMs);
      }
    }
  }, []);

  /* --- open / close a look --- */
  const openDetail = useCallback(
    (idx: number) => {
      if (openIndexRef.current !== null) return;
      openIndexRef.current = idx;
      pausedRef.current = true;
      setOpenIndex(idx);
      setHovered(null);
      modelRefs.current.forEach((el, i) => {
        if (!el || i === idx) return;
        el.style.transition = "opacity 0.5s ease";
        el.style.opacity = "0";
      });
      positionDetail(idx, true);
      window.history.pushState({ mafiaDetail: true, idx }, "");
    },
    [positionDetail]
  );

  const closeDetail = useCallback(() => {
    const idx = openIndexRef.current;
    if (idx === null) return;
    const el = modelRefs.current[idx];
    modelRefs.current.forEach((other, i) => {
      if (!other || i === idx) return;
      other.style.opacity = "1";
    });
    if (el) {
      el.classList.add("detail");
      /* Count comes from the ref array, not from `items`, so a slide added or
         removed while a look was open cannot leave this computing the wrap
         against a stale length. */
      place(el, idx, progRef.current, modelRefs.current.length);
      const settle = cfgRef.current.transitionMs;
      setTimeout(() => el.classList.remove("detail"), settle);
    }
    openIndexRef.current = null;
    pausedRef.current = false;
    setOpenIndex(null);
  }, [place]);

  useEffect(() => {
    const onPop = () => {
      if (openIndexRef.current !== null) closeDetail();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openIndexRef.current !== null) closeDetail();
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
    };
  }, [closeDetail]);

  /* --- hover pause + dim --- */
  const onEnter = (i: number) => {
    if (openIndexRef.current !== null) return;
    pausedRef.current = true;
    setHovered(i);
  };
  const onLeave = () => {
    if (openIndexRef.current !== null) return;
    pausedRef.current = false;
    setHovered(null);
  };

  /* Keep the ref array in step when the owner adds or removes pieces. */
  useEffect(() => {
    modelRefs.current.length = items.length;
    openIndexRef.current = null;
    pausedRef.current = false;
    setOpenIndex(null);
    setHovered(null);
  }, [items.length]);

  const active = openIndex !== null ? items[openIndex] ?? null : null;
  const activeProduct = active?.product ?? null;

  if (items.length === 0) {
    return (
      <div className="runway-root">
        <div className="empty-state" style={{ height: "100vh" }}>
          <div className="empty-title">The runway is empty</div>
          <div className="empty-sub">
            No slides are visible. Sign in as the owner to manage the carousel.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="runway-root"
      style={
        {
          // The stage CSS sizes each look from these, so an owner change
          // takes effect without touching the stylesheet.
          "--look-w": `${cfg.runwayItemWidth}px`,
          "--look-h": `${cfg.runwayItemHeight}px`,
        } as React.CSSProperties
      }
    >
      <div className="stage" ref={stageRef}>
        <div id="models">
          {items.map(({ slide, product, headline }, i) => {
            const media = slideMedia(slide);
            return (
            <button
              key={slide.id}
              ref={(el) => {
                modelRefs.current[i] = el;
              }}
              className={`model${
                hovered !== null && hovered !== i ? " dimmed" : ""
              }`}
              onMouseEnter={() => onEnter(i)}
              onMouseLeave={onLeave}
              onClick={() => openDetail(i)}
              aria-label={`View ${headline}`}
              tabIndex={-1}
            >
              <div className="model-inner">
                {media ? (
                  <MediaFrame
                    className="runway-media"
                    media={{ ...media, alt: media.alt ?? headline }}
                    fit="contain"
                    frameAspect={lookAspect}
                    /* The first few looks are on screen at once; the rest
                       wait until they travel into view. */
                    eager={i < 3}
                    fallback={
                      product ? (
                        <GarmentSwatch
                          product={product}
                          size="hero"
                          frameAspect={lookAspect}
                        />
                      ) : (
                        <span className="runway-slide-title">{headline}</span>
                      )
                    }
                  />
                ) : product?.img ? (
                  <img
                    src={product.img}
                    alt=""
                    className="watch-img"
                    draggable={false}
                  />
                ) : product ? (
                  <div className="fill runway-garment">
                    <GarmentSwatch
                      product={product}
                      size="hero"
                      frameAspect={lookAspect}
                    />
                  </div>
                ) : (
                  <div className="fill runway-garment">
                    <span className="runway-slide-title">{headline}</span>
                  </div>
                )}
              </div>
            </button>
            );
          })}
        </div>
      </div>

      {/* Manual navigation. Toggled from Admin -> Carousel -> Settings; the
          loop keeps running normally when these are turned off. */}
      {cfg.showArrows && items.length > 1 && openIndex === null && (
        <div className="runway-nav">
          <button
            className="runway-arrow prev"
            onClick={() => nudge(-1)}
            aria-label="Previous looks"
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            className="runway-arrow next"
            onClick={() => nudge(1)}
            aria-label="Next looks"
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
      )}

      {openIndex === null && (
        <div className="runway-hint">
          <span className="runway-creed">{settings.tagline}</span>
          <span className="runway-cue">{settings.runwayCue}</span>
        </div>
      )}

      <div className={`panel panel-left${active ? " visible" : ""}`}>
        <div className="name">{active?.headline}</div>
        <div className="desc">{active?.description}</div>
        <div className="meta">{activeProduct?.category}</div>
      </div>

      <div className={`panel panel-right${active ? " visible" : ""}`}>
        <div className="price">
          {activeProduct ? formatPrice(activeProduct.price) : ""}
        </div>
        <button
          className="preorder-btn"
          onClick={(e) => {
            e.stopPropagation();
            if (activeProduct) {
              addToCart(
                activeProduct,
                activeProduct.sizes[0],
                activeProduct.colours[0].name,
                1
              );
              toast("Added to cart");
            } else if (active?.ctaHref) {
              navigate(active.ctaHref);
            }
          }}
        >
          {active?.ctaLabel || "Preorder"}
        </button>
        <button
          className="panel-ghost-btn"
          onClick={(e) => {
            e.stopPropagation();
            if (active?.ctaHref) navigate(active.ctaHref);
          }}
        >
          View details
        </button>
        <button className="panel-ghost-btn" onClick={() => closeDetail()}>
          Close
        </button>
      </div>
    </div>
  );
}
