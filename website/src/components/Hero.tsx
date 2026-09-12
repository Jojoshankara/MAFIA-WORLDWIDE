import { Link } from "react-router-dom";
import type { HeroSettings } from "../types";
import MediaFrame from "./media/MediaFrame";

/* ============================================================
   HERO
   The first thing a visitor sees. Every value comes from the
   owner panel (Admin → Hero); nothing here is hard-coded copy.
   ============================================================ */

interface HeroProps {
  hero: HeroSettings;
  /** Renders smaller and inert, for the preview panel in the owner panel. */
  preview?: boolean;
  /**
   * Makes the primary call to action a button that runs this instead of a
   * link that navigates. The entrance uses it: its CTA means "let me in",
   * which is a thing that happens on this page rather than a destination.
   */
  onCta?: () => void;
  ctaAsButton?: boolean;
}

/** Links starting with a scheme or "//" leave the app, so they need an <a>. */
function isExternal(href: string): boolean {
  return /^(https?:)?\/\//i.test(href) || href.startsWith("mailto:");
}

function HeroLink({
  href,
  className,
  children,
  preview,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
  preview?: boolean;
}) {
  // In the preview panel the buttons are shown but must not navigate the
  // owner away from the editor mid-edit.
  if (preview) {
    return (
      <span className={className} role="button" aria-disabled="true">
        {children}
      </span>
    );
  }
  if (isExternal(href)) {
    return (
      <a className={className} href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link className={className} to={href || "/shop/all"}>
      {children}
    </Link>
  );
}

export default function Hero({
  hero,
  preview = false,
  onCta,
  ctaAsButton = false,
}: HeroProps) {
  /* A switched-off hero renders nothing on the site — but in the owner's
     preview it must still be drawn, or they are designing something they
     cannot see. The panel puts a "switched off" note over the top, so the
     state is still obvious. */
  if (!hero.enabled && !preview) return null;

  const hasMedia = !!hero.media?.src;
  // A 3D model is interactive, so the copy must not sit on top of it and eat
  // the drag. It gets a split layout instead of an overlay.
  const isModel = hero.media?.kind === "model3d";

  const classes = [
    "hero",
    `hero-align-${hero.align}`,
    `hero-height-${hero.height}`,
    `hero-type-${hero.typeface}`,
    `hero-anim-${hero.animation}`,
    isModel && hasMedia ? "hero-split" : "",
    hasMedia ? "hero-has-media" : "hero-plain",
    preview ? "hero-preview" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const showAnyCta =
    (hero.showCta && hero.ctaLabel.trim()) ||
    (hero.showSecondary && hero.secondaryLabel.trim());

  return (
    <section
      className={classes}
      style={{
        // Owner-set values reach the DOM as custom properties rather than as
        // a growing pile of inline rules.
        ...(hero.backgroundColour
          ? { "--hero-bg": hero.backgroundColour }
          : {}),
        "--hero-overlay": String(
          Math.min(Math.max(hero.overlay, 0), 100) / 100
        ),
        "--hero-title-scale": String(
          Math.min(Math.max(hero.titleScale, 0.6), 1.8)
        ),
      } as React.CSSProperties}
      aria-label="Introduction"
    >
      {hasMedia && (
        <div className="hero-media">
          <MediaFrame
            media={hero.media!}
            /* A model needs its whole bounding box; flat media should fill. */
            fit={isModel ? "contain" : "cover"}
            /* Above the fold — never wait for an intersection here. */
            eager
          />
          {!isModel && <div className="hero-scrim" aria-hidden="true" />}
        </div>
      )}

      <div className="hero-inner">
        <div className="hero-copy">
          {hero.showEyebrow && hero.eyebrow.trim() && (
            <span className="hero-eyebrow">{hero.eyebrow}</span>
          )}

          {hero.showTitle && hero.title.trim() && (
            <h1 className="hero-title">{hero.title}</h1>
          )}

          {hero.showSubtitle && hero.subtitle.trim() && (
            <p className="hero-subtitle">{hero.subtitle}</p>
          )}

          {showAnyCta && (
            <div className="hero-actions">
              {hero.showCta && hero.ctaLabel.trim() &&
                (ctaAsButton ? (
                  <button
                    type="button"
                    className="hero-cta"
                    onClick={preview ? undefined : onCta}
                    aria-disabled={preview || undefined}
                  >
                    {hero.ctaLabel}
                  </button>
                ) : (
                  <HeroLink
                    href={hero.ctaHref}
                    className="hero-cta"
                    preview={preview}
                  >
                    {hero.ctaLabel}
                  </HeroLink>
                ))}
              {hero.showSecondary && hero.secondaryLabel.trim() && (
                <HeroLink
                  href={hero.secondaryHref}
                  className="hero-cta secondary"
                  preview={preview}
                >
                  {hero.secondaryLabel}
                </HeroLink>
              )}
            </div>
          )}
        </div>
      </div>

      {hero.showScrollCue && !preview && (
        <span className="hero-scroll-cue" aria-hidden="true">
          <span className="hero-scroll-line" />
          Scroll
        </span>
      )}
    </section>
  );
}
