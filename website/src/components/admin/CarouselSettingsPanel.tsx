import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../../store/useStore";
import { useToast } from "../Toast";
import { CAROUSEL_LIMITS } from "../../config/hero";
import type { CarouselDirection } from "../../types";
import Carousel, { type Breakpoint } from "../Carousel";

/* ============================================================
   CAROUSEL SETTINGS
   Size, movement and navigation for both carousels — the home
   runway and the slide carousel on collection pages. Every
   control here changes what visitors see; there are no
   decorative switches.
   ============================================================ */

/** Common display proportions, plus "auto" to use the fixed height instead. */
const ASPECT_OPTIONS = [
  { value: "auto", label: "Use the height below" },
  { value: "1 / 1", label: "Square (1:1)" },
  { value: "4 / 5", label: "Portrait (4:5)" },
  { value: "3 / 4", label: "Portrait (3:4)" },
  { value: "3 / 2", label: "Landscape (3:2)" },
  { value: "16 / 9", label: "Widescreen (16:9)" },
];

/** Preview widths, so the owner can check each layout without resizing. */
const DEVICES: { key: Breakpoint; label: string; width: number }[] = [
  { key: "desktop", label: "Desktop", width: 1200 },
  { key: "tablet", label: "Tablet", width: 820 },
  { key: "mobile", label: "Mobile", width: 390 },
];

export default function CarouselSettingsPanel() {
  const live = useStore((s) => s.settings.carousel);
  const draft = useStore((s) => s.settings.carouselDraft);
  const updateCarousel = useStore((s) => s.updateCarouselDraft);
  const applyCarousel = useStore((s) => s.applyCarousel);
  const discardDraft = useStore((s) => s.discardCarouselDraft);
  const resetCarousel = useStore((s) => s.resetCarousel);
  const toast = useToast();

  const [device, setDevice] = useState<Breakpoint>("desktop");

  /* Controls edit the draft; the draft starts as a copy of what is live, so
     changing one field never blanks the rest. */
  const carousel = draft ?? live;
  const hasChanges = draft !== null;

  const L = CAROUSEL_LIMITS;

  const num =
    <K extends keyof typeof carousel>(key: K) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      updateCarousel({ [key]: Number(e.target.value) } as never);

  return (
    <div className="carousel-settings">
      {/* ---------------- apply / discard ---------------- */}
      <div className="toolbar">
        <button
          className={`chip${hasChanges ? " active" : ""}`}
          disabled={!hasChanges}
          onClick={() => {
            applyCarousel();
            toast("Carousel settings applied — they're live now");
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

      {/* ---------------- live preview ---------------- */}
      <h3 className="admin-subhead">Preview</h3>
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
        <span className="toolbar-count">
          {DEVICES.find((d) => d.key === device)!.width}px wide
        </span>
      </div>

      <div className="carousel-preview-frame">
        {/* Rendered at the chosen width so the item count and spacing are the
            real ones for that screen size, not a squeezed desktop layout. */}
        <div
          className="carousel-preview-stage"
          style={{ width: DEVICES.find((d) => d.key === device)!.width }}
        >
          <Carousel settings={carousel} forceBreakpoint={device} />
        </div>
      </div>
      <div className="field-help" style={{ marginBottom: 8 }}>
        This is the collection-page carousel. Runway speed and direction affect
        the home page — use <strong>Preview on the site</strong> to check those.
      </div>

      {/* ---------------- item size ---------------- */}
      <h3 className="admin-subhead">Item size</h3>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="car-w">
            Item width — {carousel.itemWidth}px
          </label>
          <input
            id="car-w"
            type="range"
            min={L.itemWidth[0]}
            max={L.itemWidth[1]}
            step={10}
            value={carousel.itemWidth}
            onChange={num("itemWidth")}
          />
        </div>
        <div className="form-group">
          <label htmlFor="car-h">
            Item height — {carousel.itemHeight}px
          </label>
          <input
            id="car-h"
            type="range"
            min={L.itemHeight[0]}
            max={L.itemHeight[1]}
            step={10}
            value={carousel.itemHeight}
            onChange={num("itemHeight")}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="car-max">
            Maximum item width — {carousel.maxItemWidth}px
          </label>
          <input
            id="car-max"
            type="range"
            min={L.maxItemWidth[0]}
            max={L.maxItemWidth[1]}
            step={20}
            value={carousel.maxItemWidth}
            onChange={num("maxItemWidth")}
          />
          <div className="field-help">
            Stops items stretching awkwardly wide on a large screen.
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="car-gap">Spacing between items — {carousel.gap}px</label>
          <input
            id="car-gap"
            type="range"
            min={L.gap[0]}
            max={L.gap[1]}
            step={2}
            value={carousel.gap}
            onChange={num("gap")}
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="car-aspect">Display proportions</label>
        <select
          id="car-aspect"
          value={carousel.aspectRatio}
          onChange={(e) => updateCarousel({ aspectRatio: e.target.value })}
        >
          {ASPECT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {/* ---------------- home runway ---------------- */}
      <h3 className="admin-subhead">Home runway look size</h3>
      <div className="field-help" style={{ marginBottom: 12 }}>
        The runway on the home page draws its looks on a full-screen stage, so
        it is sized separately from the cards in the row above.
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="car-rw">
            Look width — {carousel.runwayItemWidth}px
          </label>
          <input
            id="car-rw"
            type="range"
            min={L.runwayItemWidth[0]}
            max={L.runwayItemWidth[1]}
            step={10}
            value={carousel.runwayItemWidth}
            onChange={num("runwayItemWidth")}
          />
        </div>
        <div className="form-group">
          <label htmlFor="car-rh">
            Look height — {carousel.runwayItemHeight}px
          </label>
          <input
            id="car-rh"
            type="range"
            min={L.runwayItemHeight[0]}
            max={L.runwayItemHeight[1]}
            step={10}
            value={carousel.runwayItemHeight}
            onChange={num("runwayItemHeight")}
          />
        </div>
      </div>

      {/* ---------------- visible items ---------------- */}
      <h3 className="admin-subhead">Items in view</h3>
      <div className="field-help" style={{ marginBottom: 12 }}>
        Set separately per screen size, so a phone gets a layout of its own
        rather than a shrunken desktop one.
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="car-vd">Desktop — {carousel.visibleDesktop}</label>
          <input
            id="car-vd"
            type="range"
            min={L.visible[0]}
            max={L.visible[1]}
            step={1}
            value={carousel.visibleDesktop}
            onChange={num("visibleDesktop")}
          />
        </div>
        <div className="form-group">
          <label htmlFor="car-vt">Tablet — {carousel.visibleTablet}</label>
          <input
            id="car-vt"
            type="range"
            min={L.visible[0]}
            max={L.visible[1]}
            step={1}
            value={carousel.visibleTablet}
            onChange={num("visibleTablet")}
          />
        </div>
        <div className="form-group">
          <label htmlFor="car-vm">Mobile — {carousel.visibleMobile}</label>
          <input
            id="car-vm"
            type="range"
            min={L.visible[0]}
            max={L.visible[1]}
            step={1}
            value={carousel.visibleMobile}
            onChange={num("visibleMobile")}
          />
        </div>
      </div>

      {/* ---------------- movement ---------------- */}
      <h3 className="admin-subhead">Movement</h3>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="car-dir">Direction</label>
          <select
            id="car-dir"
            value={carousel.direction}
            onChange={(e) =>
              updateCarousel({
                direction: e.target.value as CarouselDirection,
              })
            }
          >
            <option value="forward">Forward — right to left</option>
            <option value="reverse">Reverse — left to right</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="car-speed">
            Runway speed — {carousel.speed}px per second
          </label>
          <input
            id="car-speed"
            type="range"
            min={L.speed[0]}
            max={L.speed[1]}
            step={2}
            value={carousel.speed}
            onChange={num("speed")}
          />
          <div className="field-help">
            How fast looks travel across the home page. 0 holds them still.
          </div>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="car-trans">
            Transition length — {carousel.transitionMs}ms
          </label>
          <input
            id="car-trans"
            type="range"
            min={L.transitionMs[0]}
            max={L.transitionMs[1]}
            step={25}
            value={carousel.transitionMs}
            onChange={num("transitionMs")}
          />
          <div className="field-help">
            How long one slide takes to move into place.
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="car-per">
            Items moved per step — {carousel.itemsPerMove}
          </label>
          <input
            id="car-per"
            type="range"
            min={L.itemsPerMove[0]}
            max={L.itemsPerMove[1]}
            step={1}
            value={carousel.itemsPerMove}
            onChange={num("itemsPerMove")}
          />
        </div>
      </div>

      <label className="admin-check">
        <input
          type="checkbox"
          checked={carousel.autoPlay}
          onChange={(e) => updateCarousel({ autoPlay: e.target.checked })}
        />
        Move on its own (auto play)
      </label>

      {carousel.autoPlay && (
        <div className="form-group">
          <label htmlFor="car-interval">
            Pause between steps — {(carousel.autoPlayMs / 1000).toFixed(1)}s
          </label>
          <input
            id="car-interval"
            type="range"
            min={L.autoPlayMs[0]}
            max={L.autoPlayMs[1]}
            step={100}
            value={carousel.autoPlayMs}
            onChange={num("autoPlayMs")}
          />
        </div>
      )}

      <label className="admin-check">
        <input
          type="checkbox"
          checked={carousel.loop}
          onChange={(e) => updateCarousel({ loop: e.target.checked })}
        />
        Infinite scrolling — carry on past the last item
      </label>
      <div className="field-help" style={{ marginBottom: 16 }}>
        With this off, the arrows grey out at the first and last item so
        visitors can see there is nothing further that way. The home runway is
        a continuous loop by design and always cycles.
      </div>

      {/* ---------------- navigation ---------------- */}
      <h3 className="admin-subhead">Navigation</h3>

      <label className="admin-check">
        <input
          type="checkbox"
          checked={carousel.showArrows}
          onChange={(e) => updateCarousel({ showArrows: e.target.checked })}
        />
        Show previous / next arrows
      </label>
      <div className="field-help" style={{ marginBottom: 12 }}>
        Turning these off removes arrow navigation only — the carousel keeps
        running, and the dots and keyboard arrows still work.
      </div>

      <label className="admin-check">
        <input
          type="checkbox"
          checked={carousel.showDots}
          onChange={(e) => updateCarousel({ showDots: e.target.checked })}
        />
        Show position dots
      </label>

      <div className="toolbar" style={{ marginTop: 22 }}>
        <button
          className="chip"
          onClick={() => {
            resetCarousel();
            toast("Reset to defaults — not applied yet");
          }}
        >
          Reset to defaults
        </button>
      </div>

      <div className="admin-note">
        These settings apply everywhere the carousel appears — the home runway
        and the collection pages. Nothing changes for visitors until you press
        Apply changes, so you can tune freely and preview first.
      </div>
    </div>
  );
}
