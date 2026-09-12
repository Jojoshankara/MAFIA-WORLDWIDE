import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useStore } from "../../store/useStore";
import { useToast } from "../Toast";
import type {
  HeroAlign,
  HeroAnimation,
  HeroHeight,
  HeroTypeface,
} from "../../types";
import Hero from "../Hero";
import MediaPicker from "./MediaPicker";

/* ============================================================
   HERO EDITOR
   Edits an unpublished draft and previews it live. Visitors keep
   seeing the published hero until the owner presses Publish, so
   half-finished copy is never on the shop front.

   It edits two heroes: the one on the home page, and the entrance
   shown once before the shop. They are the same shape and the
   same renderer, so this is one editor pointed at one or the
   other rather than a second screen to keep in step — which is
   also why a control added here appears for both.
   ============================================================ */

type Target = "home" | "entrance";

const ALIGNMENTS: { value: HeroAlign; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "centre", label: "Centre" },
  { value: "right", label: "Right" },
];

const HEIGHTS: { value: HeroHeight; label: string }[] = [
  { value: "compact", label: "Compact" },
  { value: "standard", label: "Standard" },
  { value: "tall", label: "Tall" },
  { value: "full", label: "Full screen" },
];

const TYPEFACES: { value: HeroTypeface; label: string }[] = [
  { value: "display", label: "Display — heavy, uppercase" },
  { value: "serif", label: "Serif — editorial" },
  { value: "mono", label: "Mono — technical" },
];

const ANIMATIONS: { value: HeroAnimation; label: string }[] = [
  { value: "none", label: "None" },
  { value: "fade", label: "Fade in" },
  { value: "rise", label: "Rise up" },
  { value: "stagger", label: "Stagger — one line at a time" },
];

export default function HeroEditor() {
  const settings = useStore((s) => s.settings);
  const updateHeroDraft = useStore((s) => s.updateHeroDraft);
  const publishHero = useStore((s) => s.publishHero);
  const discardHeroDraft = useStore((s) => s.discardHeroDraft);
  const resetHero = useStore((s) => s.resetHero);
  const updateEntranceDraft = useStore((s) => s.updateEntranceDraft);
  const publishEntrance = useStore((s) => s.publishEntrance);
  const discardEntranceDraft = useStore((s) => s.discardEntranceDraft);
  const resetEntrance = useStore((s) => s.resetEntrance);
  const toast = useToast();

  const [target, setTarget] = useState<Target>("home");
  const isEntrance = target === "entrance";

  /* The draft starts life as a copy of what is live, so the editor always
     has a complete hero to show even before the first edit. */
  const draft = isEntrance
    ? settings.entranceDraft ?? settings.entrance
    : settings.heroDraft ?? settings.hero;
  const hasChanges = isEntrance
    ? settings.entranceDraft !== null
    : settings.heroDraft !== null;

  const publish = isEntrance ? publishEntrance : publishHero;
  const discard = isEntrance ? discardEntranceDraft : discardHeroDraft;
  const reset = isEntrance ? resetEntrance : resetHero;
  const noun = isEntrance ? "Entrance" : "Hero";

  const set = <K extends keyof typeof draft>(
    key: K,
    value: (typeof draft)[K]
  ) =>
    isEntrance
      ? updateEntranceDraft({ [key]: value } as never)
      : updateHeroDraft({ [key]: value } as never);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Which of the two this is editing. Both live under the panel's
          existing Hero button, so there is one place to look. */}
      <div className="toolbar" role="tablist" aria-label="Which hero">
        <button
          role="tab"
          aria-selected={!isEntrance}
          className={`filter-key${!isEntrance ? " active" : ""}`}
          onClick={() => setTarget("home")}
        >
          Main home hero
        </button>
        <button
          role="tab"
          aria-selected={isEntrance}
          className={`filter-key${isEntrance ? " active" : ""}`}
          onClick={() => setTarget("entrance")}
        >
          Entrance{settings.entrance.enabled ? "" : " — off"}
        </button>
      </div>

      <div className="toolbar">
        <button
          className={`chip${hasChanges ? " active" : ""}`}
          onClick={() => {
            if (!hasChanges) {
              toast("No changes to publish");
              return;
            }
            publish();
            toast(`${noun} published — it's live now`);
          }}
          disabled={!hasChanges}
        >
          {hasChanges ? "Publish changes" : "Published"}
        </button>
        <button
          className="chip"
          onClick={() => {
            discard();
            toast("Draft discarded");
          }}
          disabled={!hasChanges}
        >
          Discard draft
        </button>
        <Link
          className="chip"
          to="/?preview=hero"
          target="_blank"
          rel="noreferrer"
        >
          Preview on the site ↗
        </Link>
        <button
          className="chip"
          onClick={() => {
            reset();
            toast("Hero reset to the packaged default — not yet published");
          }}
        >
          Reset to default
        </button>
        <span className="toolbar-count">
          {hasChanges ? "Unpublished changes" : "Live version"}
        </span>
      </div>

      {hasChanges && (
        <div className="notice-box" style={{ marginBottom: 20 }}>
          You're editing a draft. Visitors still see the published hero until
          you press <strong>Publish changes</strong>.
        </div>
      )}

      {/* ---------- live preview ---------- */}
      <h3 className="admin-subhead">Preview</h3>
      <div className="hero-preview-frame">
        <Hero hero={draft} preview />
        {!draft.enabled && (
          <div className="hero-preview-off">
            {isEntrance
              ? "Entrance is switched off — visitors go straight to the shop."
              : "Hero is switched off — the page starts at the runway."}
          </div>
        )}
      </div>

      {/* ---------- content ---------- */}
      <h3 className="admin-subhead">Content</h3>

      <label className="admin-check">
        <input
          type="checkbox"
          checked={draft.enabled}
          onChange={(e) => set("enabled", e.target.checked)}
        />
        {isEntrance
          ? "Show the entrance before the shop"
          : "Show the hero on the home page"}
      </label>

      {/* The one control the entrance has and the home hero does not:
          the home hero is part of a page, so it is always there. */}
      {isEntrance && (
        <label className="admin-check">
          <input
            type="checkbox"
            checked={
              (draft as typeof draft & { showOncePerSession?: boolean })
                .showOncePerSession ?? true
            }
            onChange={(e) =>
              updateEntranceDraft({ showOncePerSession: e.target.checked })
            }
          />
          Only once per visit — a shopper who has already come through goes
          straight to the shop
        </label>
      )}

      <div className="form-group">
        <label htmlFor="hero-eyebrow">Eyebrow — the small line above</label>
        <input
          id="hero-eyebrow"
          value={draft.eyebrow}
          onChange={(e) => set("eyebrow", e.target.value)}
        />
      </div>

      <div className="form-group">
        <label htmlFor="hero-title">Title</label>
        <textarea
          id="hero-title"
          rows={2}
          value={draft.title}
          onChange={(e) => set("title", e.target.value)}
        />
      </div>

      <div className="form-group">
        <label htmlFor="hero-subtitle">Subtitle</label>
        <textarea
          id="hero-subtitle"
          rows={3}
          value={draft.subtitle}
          onChange={(e) => set("subtitle", e.target.value)}
        />
      </div>

      {/* ---------- buttons ---------- */}
      <h3 className="admin-subhead">Buttons</h3>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="hero-cta">Main button label</label>
          <input
            id="hero-cta"
            value={draft.ctaLabel}
            onChange={(e) => set("ctaLabel", e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="hero-cta-href">Main button link</label>
          <input
            id="hero-cta-href"
            value={draft.ctaHref}
            placeholder="/shop/new"
            onChange={(e) => set("ctaHref", e.target.value)}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="hero-second">Second button label</label>
          <input
            id="hero-second"
            value={draft.secondaryLabel}
            onChange={(e) => set("secondaryLabel", e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="hero-second-href">Second button link</label>
          <input
            id="hero-second-href"
            value={draft.secondaryHref}
            placeholder="/journal"
            onChange={(e) => set("secondaryHref", e.target.value)}
          />
        </div>
      </div>

      {/* ---------- media ---------- */}
      <h3 className="admin-subhead">Background</h3>

      <MediaPicker
        label="Hero media"
        value={draft.media}
        onChange={(media) => set("media", media)}
        folder="hero"
        help="Sits behind the headline. A 3D model gets its own half of the hero so visitors can turn it."
      />

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="hero-bg">Background colour</label>
          <div className="colour-field">
            <input
              id="hero-bg"
              type="color"
              value={draft.backgroundColour ?? "#111111"}
              onChange={(e) => set("backgroundColour", e.target.value)}
            />
            <button
              type="button"
              className="link-btn"
              onClick={() => set("backgroundColour", null)}
            >
              Use the site background
            </button>
          </div>
          <div className="field-help">
            Shown when there is no media, and behind media that doesn't fill
            the frame.
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="hero-overlay">
            Darken media — {draft.overlay}%
          </label>
          <input
            id="hero-overlay"
            type="range"
            min={0}
            max={100}
            step={1}
            value={draft.overlay}
            onChange={(e) => set("overlay", Number(e.target.value))}
          />
          <div className="field-help">
            Higher keeps the headline readable over a busy photo.
          </div>
        </div>
      </div>

      {/* ---------- layout & type ---------- */}
      <h3 className="admin-subhead">Layout &amp; type</h3>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="hero-align">Alignment</label>
          <select
            id="hero-align"
            value={draft.align}
            onChange={(e) => set("align", e.target.value as HeroAlign)}
          >
            {ALIGNMENTS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="hero-height">Height</label>
          <select
            id="hero-height"
            value={draft.height}
            onChange={(e) => set("height", e.target.value as HeroHeight)}
          >
            {HEIGHTS.map((h) => (
              <option key={h.value} value={h.value}>
                {h.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="hero-typeface">Headline typeface</label>
          <select
            id="hero-typeface"
            value={draft.typeface}
            onChange={(e) => set("typeface", e.target.value as HeroTypeface)}
          >
            {TYPEFACES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="hero-scale">
            Headline size — {Math.round(draft.titleScale * 100)}%
          </label>
          <input
            id="hero-scale"
            type="range"
            min={0.6}
            max={1.8}
            step={0.05}
            value={draft.titleScale}
            onChange={(e) => set("titleScale", Number(e.target.value))}
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="hero-anim">Entrance animation</label>
        <select
          id="hero-anim"
          value={draft.animation}
          onChange={(e) => set("animation", e.target.value as HeroAnimation)}
        >
          {ANIMATIONS.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
        <div className="field-help">
          Visitors who've asked their device for reduced motion always see the
          hero at rest, whichever option is chosen here.
        </div>
      </div>

      {/* ---------- visibility ---------- */}
      <h3 className="admin-subhead">Show or hide each part</h3>

      <div className="admin-check-grid">
        <label className="admin-check">
          <input
            type="checkbox"
            checked={draft.showEyebrow}
            onChange={(e) => set("showEyebrow", e.target.checked)}
          />
          Eyebrow
        </label>
        <label className="admin-check">
          <input
            type="checkbox"
            checked={draft.showTitle}
            onChange={(e) => set("showTitle", e.target.checked)}
          />
          Title
        </label>
        <label className="admin-check">
          <input
            type="checkbox"
            checked={draft.showSubtitle}
            onChange={(e) => set("showSubtitle", e.target.checked)}
          />
          Subtitle
        </label>
        <label className="admin-check">
          <input
            type="checkbox"
            checked={draft.showCta}
            onChange={(e) => set("showCta", e.target.checked)}
          />
          Main button
        </label>
        <label className="admin-check">
          <input
            type="checkbox"
            checked={draft.showSecondary}
            onChange={(e) => set("showSecondary", e.target.checked)}
          />
          Second button
        </label>
        <label className="admin-check">
          <input
            type="checkbox"
            checked={draft.showScrollCue}
            onChange={(e) => set("showScrollCue", e.target.checked)}
          />
          Scroll cue
        </label>
      </div>

      <div className="admin-note">
        The hero is the first thing a visitor sees, above the runway. Changes
        here are saved as a draft as you type — press Publish to put them live.
      </div>
    </motion.div>
  );
}
