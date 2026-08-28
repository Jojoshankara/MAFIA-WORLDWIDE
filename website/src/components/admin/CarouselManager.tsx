import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { useStore } from "../../store/useStore";
import { useToast } from "../Toast";
import type { Slide } from "../../types";
import { resolveSlide } from "../../lib/slides";

/** Data-URL media is held in localStorage, so keep uploads modest. */
const MAX_IMAGE_BYTES = 1_200_000;
const MAX_VIDEO_BYTES = 2_500_000;

export default function CarouselManager() {
  const slides = useStore((s) => s.slides);
  const catalog = useStore((s) => s.catalog);
  const addSlide = useStore((s) => s.addSlide);
  const updateSlide = useStore((s) => s.updateSlide);
  const removeSlide = useStore((s) => s.removeSlide);
  const moveSlide = useStore((s) => s.moveSlide);
  const resetSlides = useStore((s) => s.resetSlides);
  const syncSlides = useStore((s) => s.syncSlidesWithCatalog);
  const toast = useToast();

  const [editing, setEditing] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const visibleCount = slides.filter((s) => s.visible).length;
  const linkedIds = new Set(slides.map((s) => s.productId).filter(Boolean));
  const unlisted = catalog.filter((p) => !linkedIds.has(p.id)).length;

  const pickMedia = (id: string, file: File | undefined) => {
    if (!file) return;
    const isVideo = file.type.startsWith("video/");
    const cap = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size > cap) {
      setError(
        `${file.name} is ${(file.size / 1_000_000).toFixed(1)}MB — keep ${
          isVideo ? "video" : "images"
        } under ${(cap / 1_000_000).toFixed(1)}MB, it is stored in this browser.`
      );
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () =>
      updateSlide(id, {
        media: String(reader.result),
        mediaType: isVideo ? "video" : "image",
      });
    reader.readAsDataURL(file);
  };

  const createSlide = () => {
    const slide: Slide = {
      id: `slide-${Date.now().toString(36)}`,
      productId: null,
      media: null,
      mediaType: "image",
      headline: "NEW SLIDE",
      description: "Describe this look.",
      ctaLabel: "Shop now",
      ctaHref: "/shop/new",
      visible: true,
    };
    addSlide(slide);
    setEditing(slide.id);
    toast("Slide added");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="toolbar">
        <button className="chip active" onClick={createSlide}>
          + Add slide
        </button>
        <button
          className={`chip${unlisted ? " active" : ""}`}
          onClick={() => {
            const added = syncSlides();
            toast(
              added
                ? `${added} product${added === 1 ? "" : "s"} added to the carousel`
                : "Every product is already in the carousel"
            );
          }}
        >
          {unlisted ? `Add ${unlisted} missing` : "In sync with inventory"}
        </button>
        <button
          className="chip"
          onClick={() => {
            resetSlides();
            setEditing(null);
            toast("Carousel reset");
          }}
        >
          Reset to catalog
        </button>
        <span className="toolbar-count">
          {visibleCount} of {slides.length} showing · max 7 walk the runway
        </span>
      </div>

      {error && <div className="field-error">{error}</div>}

      {slides.length === 0 ? (
        <div className="empty-state">
          <div className="empty-title">No slides</div>
          <div className="empty-sub">
            The runway is empty. Add a slide, or reset to rebuild it from the
            catalog.
          </div>
        </div>
      ) : (
        <ol className="slide-list">
          {slides.map((slide, i) => {
            const r = resolveSlide(slide, catalog);
            const product = r.product;
            const open = editing === slide.id;
            const inherits =
              slide.headline === null && slide.description === null;

            return (
              <li
                key={slide.id}
                className={`slide-row${slide.visible ? "" : " hidden-slide"}${
                  i >= 7 ? " overflow-slide" : ""
                }`}
              >
                <div className="slide-head">
                  <div className="slide-order">
                    <button
                      className="cart-qty-btn"
                      onClick={() => moveSlide(slide.id, -1)}
                      disabled={i === 0}
                      aria-label={`Move ${r.headline} up`}
                    >
                      ↑
                    </button>
                    <span className="slide-index">{i + 1}</span>
                    <button
                      className="cart-qty-btn"
                      onClick={() => moveSlide(slide.id, 1)}
                      disabled={i === slides.length - 1}
                      aria-label={`Move ${r.headline} down`}
                    >
                      ↓
                    </button>
                  </div>

                  <div className="slide-thumb">
                    {slide.media ? (
                      slide.mediaType === "video" ? (
                        <video src={slide.media} muted />
                      ) : (
                        <img src={slide.media} alt="" />
                      )
                    ) : (
                      <span>{r.headline.charAt(0)}</span>
                    )}
                  </div>

                  <div className="slide-summary">
                    <div className="admin-piece-name">{r.headline}</div>
                    <div className="admin-piece-meta">
                      {product ? product.name : "No product linked"} ·{" "}
                      {slide.media ? slide.mediaType : "swatch"}
                      {inherits && product ? " · follows product" : ""}
                    </div>
                  </div>

                  <label className="admin-check slide-visible">
                    <input
                      type="checkbox"
                      checked={slide.visible}
                      onChange={(e) =>
                        updateSlide(slide.id, { visible: e.target.checked })
                      }
                    />
                    Show
                  </label>

                  <button
                    className="link-btn"
                    onClick={() => setEditing(open ? null : slide.id)}
                  >
                    {open ? "Close" : "Edit"}
                  </button>

                  {confirmId === slide.id ? (
                    <div className="admin-confirm">
                      <button
                        className="admin-danger"
                        onClick={() => {
                          removeSlide(slide.id);
                          setConfirmId(null);
                          if (editing === slide.id) setEditing(null);
                          toast("Slide removed");
                        }}
                      >
                        Confirm
                      </button>
                      <button
                        className="link-btn"
                        onClick={() => setConfirmId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      className="link-btn"
                      onClick={() => setConfirmId(slide.id)}
                    >
                      Delete
                    </button>
                  )}
                </div>

                {open && (
                  <div className="slide-edit">
                    <div className="form-row">
                      <div className="form-group">
                        <label>Headline</label>
                        <input
                          value={slide.headline ?? ""}
                          placeholder={product ? product.name : "Slide headline"}
                          onChange={(e) =>
                            updateSlide(slide.id, {
                              headline: e.target.value || null,
                            })
                          }
                        />
                      </div>
                      <div className="form-group">
                        <label>Linked product</label>
                        <select
                          value={slide.productId ?? ""}
                          onChange={(e) =>
                            updateSlide(slide.id, {
                              productId: e.target.value || null,
                            })
                          }
                        >
                          <option value="">None — custom slide</option>
                          {catalog.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Description</label>
                      <textarea
                        rows={2}
                        value={slide.description ?? ""}
                        placeholder={product ? product.desc : "Slide description"}
                        onChange={(e) =>
                          updateSlide(slide.id, {
                            description: e.target.value || null,
                          })
                        }
                      />
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Button label</label>
                        <input
                          value={slide.ctaLabel}
                          onChange={(e) =>
                            updateSlide(slide.id, { ctaLabel: e.target.value })
                          }
                        />
                      </div>
                      <div className="form-group">
                        <label>Button link</label>
                        <input
                          value={slide.ctaHref ?? ""}
                          placeholder={r.ctaHref}
                          onChange={(e) =>
                            updateSlide(slide.id, {
                              ctaHref: e.target.value || null,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Slide media (image or video)</label>
                      <input
                        ref={(el) => {
                          fileRefs.current[slide.id] = el;
                        }}
                        type="file"
                        accept="image/*,video/*"
                        className="admin-file"
                        onChange={(e) =>
                          pickMedia(slide.id, e.target.files?.[0])
                        }
                      />
                      {slide.media && (
                        <button
                          className="link-btn"
                          onClick={() => {
                            updateSlide(slide.id, {
                              media: null,
                              mediaType: "image",
                            });
                            const el = fileRefs.current[slide.id];
                            if (el) el.value = "";
                          }}
                        >
                          Remove media
                        </button>
                      )}
                      <div className="field-help">
                        With no media the slide uses the linked product's
                        photo. Images under 1.2MB, video under 2.5MB.
                      </div>
                      {product && (
                        <div className="field-help">
                          Leave headline, description or link empty to follow
                          the product — they then update whenever you edit it.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <div className="admin-note">
        Slides save as you type and appear on the runway immediately. Only the
        first seven visible slides walk — anything below that is greyed out
        here. New products join the carousel automatically. Deleting a product
        removes its slide only if you never customised it; a slide you edited
        is kept and simply unlinked.
      </div>
    </motion.div>
  );
}
