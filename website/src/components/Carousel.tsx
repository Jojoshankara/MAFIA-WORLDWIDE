import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatPrice, useStore } from "../store/useStore";
import GarmentSwatch from "./GarmentSwatch";
import "./Carousel.css";

interface CarouselProps {
  /** Milliseconds between automatic advances. */
  autoPlayMs?: number;
  /** Set false to require manual navigation only. */
  autoPlay?: boolean;
}

/**
 * Slide carousel driven by the owner-managed `slides` collection, so the admin
 * Carousel Manager controls this and the runway from one place.
 *
 * Auto-advances, pauses on hover and on keyboard focus, and offers prev/next
 * plus indicator dots. No animation library — the track is a flex row moved
 * with a CSS transform transition.
 */
export default function Carousel({
  autoPlayMs = 5000, // >>> EDIT: ms each slide stays before advancing.
  autoPlay = true,
}: CarouselProps) {
  const slides = useStore((s) => s.slides);
  const catalog = useStore((s) => s.catalog);
  const navigate = useNavigate();

  const visible = slides.filter((s) => s.visible);
  const count = visible.length;

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<number | null>(null);

  /* Keep the index in range if the owner removes or hides slides. */
  useEffect(() => {
    setIndex((i) => (count === 0 ? 0 : Math.min(i, count - 1)));
  }, [count]);

  const goTo = useCallback(
    (n: number) => {
      if (count === 0) return;
      setIndex(((n % count) + count) % count); // wraps both directions
    },
    [count]
  );

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  /* Auto-play. Restarts whenever the index changes so a manual jump gives a
     full interval before the next automatic advance. */
  useEffect(() => {
    if (!autoPlay || paused || count <= 1) return;
    timerRef.current = window.setTimeout(() => {
      setIndex((i) => (i + 1) % count);
    }, autoPlayMs);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [autoPlay, paused, count, index, autoPlayMs]);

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
    >
      <div className="carousel-viewport">
        <div
          className="carousel-track"
          style={{ transform: `translate3d(-${index * 100}%, 0, 0)` }}
        >
          {visible.map((slide, i) => {
            const product = slide.productId
              ? catalog.find((p) => p.id === slide.productId) ?? null
              : null;
            const current = i === index;

            return (
              <article
                className="carousel-slide"
                key={slide.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${count}: ${slide.headline}`}
                aria-hidden={!current}
              >
                <button
                  className="carousel-media"
                  onClick={() => slide.ctaHref && navigate(slide.ctaHref)}
                  tabIndex={current ? 0 : -1}
                  aria-label={`Open ${slide.headline}`}
                >
                  {slide.media ? (
                    slide.mediaType === "video" ? (
                      <video src={slide.media} autoPlay muted loop playsInline />
                    ) : (
                      <img src={slide.media} alt="" draggable={false} />
                    )
                  ) : product ? (
                    <GarmentSwatch product={product} size="hero" />
                  ) : (
                    <span className="carousel-fallback">{slide.headline}</span>
                  )}
                </button>

                <div className="carousel-copy">
                  <h2 className="carousel-headline">{slide.headline}</h2>
                  <p className="carousel-desc">{slide.description}</p>
                  {product && (
                    <p className="carousel-price">
                      {formatPrice(product.price)}
                    </p>
                  )}
                  <button
                    className="carousel-cta"
                    onClick={() => slide.ctaHref && navigate(slide.ctaHref)}
                    tabIndex={current ? 0 : -1}
                  >
                    {slide.ctaLabel || "Shop now"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {count > 1 && (
          <>
            <button
              className="carousel-arrow prev"
              onClick={prev}
              aria-label="Previous slide"
            >
              <span aria-hidden="true">‹</span>
            </button>
            <button
              className="carousel-arrow next"
              onClick={next}
              aria-label="Next slide"
            >
              <span aria-hidden="true">›</span>
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="carousel-dots" role="tablist" aria-label="Choose slide">
          {visible.map((slide, i) => (
            <button
              key={slide.id}
              role="tab"
              className={`carousel-dot${i === index ? " active" : ""}`}
              aria-selected={i === index}
              aria-label={`Go to ${slide.headline}`}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}

      <span className="sr-only" aria-live="polite">
        Slide {index + 1} of {count}
        {paused ? ", paused" : ""}
      </span>
    </section>
  );
}
