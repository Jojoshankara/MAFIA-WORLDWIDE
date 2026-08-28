import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatPrice, useStore } from "../store/useStore";
import GarmentSwatch from "./GarmentSwatch";
import { useToast } from "./Toast";

/* Path keyframes lifted verbatim from the original runway. */
const CX = [-96.5, -1.0, 108.5, 263, 460.5, 694, 1013, 1422.5, 1832];
const BY = [506, 521, 554, 600, 662, 736, 831, 961, 1091];
const SC = [
  0.034167, 0.046667, 0.0675, 0.098333, 0.139167, 0.188333, 0.251667, 0.339167,
  0.4572,
];
const NAT_W = 1200;
const NAT_H = 2980;
const PERIOD = 8;
const SLOT_MS = 4000; // >>> EDIT: ms per step. Higher = slower walk.

/** How many looks walk the runway at once. */
const MAX_LOOKS = 7; // >>> EDIT: how many looks walk at once.

/**
 * Gap between consecutive looks, in path units. The path spans PERIOD (8)
 * units, so this is roughly PERIOD / SPACING looks on screen at a time —
 * raise it to spread them further apart, lower it to pack them in.
 */
const SPACING = 1.7; // >>> EDIT: gap between looks. Higher = more spread out.

/** Longest frame step we integrate, so a stalled tab cannot cause a jump. */
const MAX_FRAME_MS = 48;

/**
 * Catmull-Rom through the keyframes. Linear interpolation changes velocity
 * abruptly at every keyframe, which reads as a stutter as a look walks
 * forward; a spline keeps speed and scale continuous across the whole path.
 */
function spline(points: number[], i: number, f: number) {
  const p0 = points[Math.max(i - 1, 0)];
  const p1 = points[i];
  const p2 = points[Math.min(i + 1, points.length - 1)];
  const p3 = points[Math.min(i + 2, points.length - 1)];
  const t2 = f * f;
  const t3 = t2 * f;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * f +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

export default function Runway() {
  const stageRef = useRef<HTMLDivElement>(null);
  const modelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const progRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const openIndexRef = useRef<number | null>(null);
  const coverScaleRef = useRef(1);

  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  const navigate = useNavigate();
  const catalog = useStore((s) => s.catalog);
  const slides = useStore((s) => s.slides);
  const settings = useStore((s) => s.settings);
  const addToCart = useStore((s) => s.addToCart);
  const toast = useToast();

  /* The carousel is owner-managed: each visible slide walks the runway, and a
     slide may either link to a product or carry its own media and copy.
     Spacing lives in a ref because the rAF loop must read the current value. */
  const items = useMemo(
    () =>
      slides
        .filter((sl) => sl.visible)
        .slice(0, MAX_LOOKS)
        .map((sl) => ({
          slide: sl,
          product: sl.productId
            ? catalog.find((p) => p.id === sl.productId) ?? null
            : null,
        })),
    [slides, catalog]
  );
  /* Looks sit a fixed SPACING apart and the cycle runs longer than the visible
     path, so there is always clear air between them. Anything past PERIOD is
     parked off-stage right by the clamp in place(). */
  const cycleRef = useRef(PERIOD + SPACING);
  cycleRef.current = Math.max(items.length * SPACING, PERIOD + SPACING);

  /* --- placement --- */
  const place = useCallback((el: HTMLElement, q: number) => {
    let i = Math.floor(q);
    let f = q - i;
    if (i >= 8) {
      i = 7;
      f = 1;
    }
    const s = spline(SC, i, f);
    const cx = spline(CX, i, f);
    const by = spline(BY, i, f);
    const x = cx - (NAT_W * s) / 2;
    const y = by - NAT_H * s;
    el.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`;
    el.style.zIndex = String(Math.round(s * 10000));
  }, []);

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
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let s = (vh * 0.9) / (NAT_H * cs);
    const maxBoxW = vw - 2 * (vw < 760 ? 40 : 300);
    if (NAT_W * s * cs > maxBoxW) s = maxBoxW / (NAT_W * cs);
    const mcy = 900 - vh / (2 * cs);
    const x = 720 - (NAT_W * s) / 2;
    const y = mcy - (NAT_H * s) / 2;
    el.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`;
    el.style.zIndex = "200000";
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

  /* --- animation loop --- */
  useEffect(() => {
    let raf = 0;
    const frame = (now: number) => {
      if (lastTimeRef.current === null) lastTimeRef.current = now;
      const dt = Math.min(now - lastTimeRef.current, MAX_FRAME_MS);
      lastTimeRef.current = now;
      if (!pausedRef.current) {
        const cycle = cycleRef.current;
        progRef.current = (progRef.current + dt / SLOT_MS) % cycle;
        for (let i = 0; i < modelRefs.current.length; i++) {
          if (i === openIndexRef.current) continue;
          const el = modelRefs.current[i];
          if (el) place(el, (i * SPACING + progRef.current) % cycle);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [place]);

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
      place(el, (idx * SPACING + progRef.current) % cycleRef.current);
      setTimeout(() => el.classList.remove("detail"), 650);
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
  const activeSlide = active?.slide ?? null;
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
    <div className="runway-root">
      <div className="stage" ref={stageRef}>
        <div id="models">
          {items.map(({ slide, product }, i) => (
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
              aria-label={`View ${slide.headline}`}
              tabIndex={-1}
            >
              <div className="model-inner">
                {slide.media ? (
                  slide.mediaType === "video" ? (
                    <video
                      src={slide.media}
                      className="watch-img"
                      autoPlay
                      muted
                      loop
                      playsInline
                    />
                  ) : (
                    <img
                      src={slide.media}
                      alt=""
                      className="watch-img"
                      draggable={false}
                    />
                  )
                ) : product?.img ? (
                  <img
                    src={product.img}
                    alt=""
                    className="watch-img"
                    draggable={false}
                  />
                ) : product ? (
                  <div className="fill runway-garment">
                    <GarmentSwatch product={product} size="hero" />
                  </div>
                ) : (
                  <div className="fill runway-garment">
                    <span className="runway-slide-title">
                      {slide.headline}
                    </span>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {openIndex === null && (
        <div className="runway-hint">
          <span className="runway-creed">{settings.tagline}</span>
          <span className="runway-cue">{settings.runwayCue}</span>
        </div>
      )}

      <div className={`panel panel-left${active ? " visible" : ""}`}>
        <div className="name">{activeSlide?.headline}</div>
        <div className="desc">{activeSlide?.description}</div>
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
            } else if (activeSlide?.ctaHref) {
              navigate(activeSlide.ctaHref);
            }
          }}
        >
          {activeSlide?.ctaLabel || "Preorder"}
        </button>
        <button
          className="panel-ghost-btn"
          onClick={(e) => {
            e.stopPropagation();
            if (activeSlide?.ctaHref) navigate(activeSlide.ctaHref);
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
