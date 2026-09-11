import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../../store/useStore";
import { useToast } from "../Toast";
import { CAROUSEL_LIMITS } from "../../config/hero";
import type { CarouselSettings } from "../../types";
import Carousel, { type Breakpoint } from "../Carousel";

/* ============================================================
   SHARED CAROUSEL SIZE CONTROLS
   The size fields, the live preview and the apply/discard
   actions live here so the Slides tab and the Settings tab can
   both offer them without either growing its own copy. One
   draft, one set of controls, whichever screen you are on.
   ============================================================ */

/** Preview widths, so the owner can check each layout without resizing. */
const DEVICES: { key: Breakpoint; label: string; width: number }[] = [
  { key: "desktop", label: "Desktop", width: 1200 },
  { key: "tablet", label: "Tablet", width: 820 },
  { key: "mobile", label: "Mobile", width: 390 },
];

/** Common display proportions, plus "auto" to use the fixed height instead. */
const ASPECT_OPTIONS = [
  { value: "auto", label: "Use the height below" },
  { value: "1 / 1", label: "Square (1:1)" },
  { value: "4 / 5", label: "Portrait (4:5)" },
  { value: "3 / 4", label: "Portrait (3:4)" },
  { value: "3 / 2", label: "Landscape (3:2)" },
  { value: "16 / 9", label: "Widescreen (16:9)" },
];

/**
 * The draft being edited, and whether it differs from what is live.
 * Both screens read the same draft, so a change made on one is already
 * there when the owner switches to the other.
 */
export function useCarouselDraft() {
  const live = useStore((s) => s.settings.carousel);
  const draft = useStore((s) => s.settings.carouselDraft);
  return {
    carousel: draft ?? live,
    hasChanges: draft !== null,
  };
}

/* ---------------- apply / discard ---------------- */

export function CarouselDraftActions({
  /** Distinguishes the two copies of this bar in toast copy. */
  context = "Carousel settings",
}: {
  context?: string;
}) {
  const { hasChanges } = useCarouselDraft();
  const applyCarousel = useStore((s) => s.applyCarousel);
  const discardDraft = useStore((s) => s.discardCarouselDraft);
  const toast = useToast();

  return (
    <>
      <div className="toolbar">
        <button
          className={`chip${hasChanges ? " active" : ""}`}
          disabled={!hasChanges}
          onClick={() => {
            applyCarousel();
            toast(`${context} applied — they're live now`);
          }}
        >
          {hasChanges ? "Apply changes" : "Applied"}
        </button>
        <button
          className="chip"
          disabled={!hasChanges}
          onClick={() => {
            discardDraft();
            toast("Changes discarded");
          }}
        >
          Discard changes
        </button>
        <Link
          className="chip"
          to="/?preview=carousel"
          target="_blank"
          rel="noreferrer"
        >
          Preview on the site ↗
        </Link>
        <span className="toolbar-count">
          {hasChanges ? "Unapplied changes" : "Live settings"}
        </span>
      </div>

      {hasChanges && (
        <div className="notice-box" style={{ marginBottom: 20 }}>
          You're editing a draft. Visitors still see the current carousel until
          you press <strong>Apply changes</strong>.
        </div>
      )}
    </>
  );
}

/* ---------------- live preview ---------------- */

export function CarouselPreview({ settings }: { settings: CarouselSettings }) {
  const [device, setDevice] = useState<Breakpoint>("desktop");
  const chosen = DEVICES.find((d) => d.key === device)!;

  return (
    <>
      <div className="toolbar" style={{ marginTop: 0 }}>
        {DEVICES.map((d) => (
          <button
            key={d.key}
            className={`chip${device === d.key ? " active" : ""}`}
            onClick={() => setDevice(d.key)}
          >
            {d.label}
          </button>
        ))}
        <span className="toolbar-count">{chosen.width}px wide</span>
      </div>

      <div className="carousel-preview-frame">
        {/* The real component at the chosen width, so the item count and
            spacing are the ones that screen size actually gets — not a
            squeezed desktop layout standing in for a phone. */}
        <div className="carousel-preview-stage" style={{ width: chosen.width }}>
          <Carousel settings={settings} forceBreakpoint={device} />
        </div>
      </div>
    </>
  );
}

/* ---------------- size fields ---------------- */

export function CarouselSizeFields({ settings }: { settings: CarouselSettings }) {
  const updateCarousel = useStore((s) => s.updateCarouselDraft);
  const L = CAROUSEL_LIMITS;

  const num =
    <K extends keyof CarouselSettings>(key: K) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      updateCarousel({ [key]: Number(e.target.value) } as never);

  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="car-w">Item width — {settings.itemWidth}px</label>
          <input
            id="car-w"
            type="range"
            min={L.itemWidth[0]}
            max={L.itemWidth[1]}
            step={10}
            value={settings.itemWidth}
            onChange={num("itemWidth")}
          />
        </div>
        <div className="form-group">
          <label htmlFor="car-h">Item height — {settings.itemHeight}px</label>
          <input
            id="car-h"
            type="range"
            min={L.itemHeight[0]}
            max={L.itemHeight[1]}
            step={10}
            value={settings.itemHeight}
            onChange={num("itemHeight")}
          />
          <div className="field-help">
            Used only when Display proportions is set to "Use the height
            below" — a ratio works out the height from the width instead.
          </div>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="car-max">
            Maximum item width — {settings.maxItemWidth}px
          </label>
          <input
            id="car-max"
            type="range"
            min={L.maxItemWidth[0]}
            max={L.maxItemWidth[1]}
            step={20}
            value={settings.maxItemWidth}
            onChange={num("maxItemWidth")}
          />
          <div className="field-help">
            Stops items stretching awkwardly wide on a large screen.
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="car-gap">
            Spacing between items — {settings.gap}px
          </label>
          <input
            id="car-gap"
            type="range"
            min={L.gap[0]}
            max={L.gap[1]}
            step={2}
            value={settings.gap}
            onChange={num("gap")}
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="car-aspect">Display proportions</label>
        <select
          id="car-aspect"
          value={settings.aspectRatio}
          onChange={(e) => updateCarousel({ aspectRatio: e.target.value })}
        >
          {ASPECT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
