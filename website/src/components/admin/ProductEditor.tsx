import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Colourway, Product } from "../../types";
import { PRODUCT_IMAGES } from "../../data/productImages";
import { formatPrice } from "../../store/useStore";
import ProductCard from "../ProductCard";
import GarmentSwatch from "../GarmentSwatch";
import ProductImage, { NO_ADJUST } from "../ProductImage";
import { useStore } from "../../store/useStore";
import type { ImageAdjust } from "../../types";

const CATEGORIES = ["apparel", "headwear", "accessories", "archive"] as const;

function shotsFor(p: Product, i: number): string[] {
  return p.colours[i]?.images ?? [];
}

/**
 * Full product editor working on a DRAFT copy. Nothing reaches the live
 * catalog until Save is pressed, so the owner can experiment and preview
 * freely, then discard.
 */
export default function ProductEditor({
  product,
  onSave,
  onCancel,
}: {
  product: Product;
  onSave: (patch: Product) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Product>(() => structuredClone(product));
  const [activeColour, setActiveColour] = useState(0);
  const [picking, setPicking] = useState<null | 0 | 1>(null);
  /** Which photo the size/position sliders are pointed at. */
  const [tuning, setTuning] = useState<0 | 1>(0);
  const savedAdjust = useStore((s) => s.settings.imageAdjust);
  const setImageAdjust = useStore((s) => s.setImageAdjust);
  /** Draft tweaks, keyed by image path — committed on Save with the product. */
  const [adjust, setAdjust] = useState<Record<string, ImageAdjust>>(
    () => structuredClone(savedAdjust ?? {})
  );
  const [error, setError] = useState<string | null>(null);

  const dirty = useMemo(
    () =>
      JSON.stringify(draft) !== JSON.stringify(product) ||
      JSON.stringify(adjust) !== JSON.stringify(savedAdjust ?? {}),
    [draft, product, adjust, savedAdjust]
  );

  /* Warn before losing unsaved work on a browser/tab close. */
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof Product>(k: K, v: Product[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setError(null);
  };

  const setColour = (i: number, patch: Partial<Colourway>) =>
    setDraft((d) => ({
      ...d,
      colours: d.colours.map((c, n) => (n === i ? { ...c, ...patch } : c)),
    }));

  const assignImage = (slot: 0 | 1, src: string | null) => {
    const current = draft.colours[activeColour]?.images ?? [];
    const next = [...current];
    if (src === null) next.splice(slot, 1);
    else next[slot] = src;
    setColour(activeColour, { images: next.filter(Boolean) });
    setPicking(null);
  };

  const addColour = () =>
    setDraft((d) => ({
      ...d,
      colours: [
        ...d.colours,
        { name: "New colour", hex: "#888888", ink: "#ffffff", images: [] },
      ],
    }));

  const removeColour = (i: number) => {
    if (draft.colours.length <= 1) {
      setError("A product needs at least one colourway.");
      return;
    }
    setDraft((d) => ({ ...d, colours: d.colours.filter((_, n) => n !== i) }));
    setActiveColour(0);
  };

  const save = () => {
    if (!draft.name.trim()) return setError("Give the product a name.");
    if (!(draft.price > 0)) return setError("Price must be above zero.");
    if (draft.stock < 0) return setError("Stock cannot be negative.");
    if (draft.sizes.length === 0) return setError("List at least one size.");
    if (draft.colours.some((c) => !c.name.trim()))
      return setError("Every colourway needs a name.");
    // Commit the photo tweaks alongside the product itself.
    for (const [path, a] of Object.entries(adjust)) {
      const isDefault = a.scale === 1 && a.x === 0 && a.y === 0;
      setImageAdjust(path, isDefault ? null : a);
    }
    for (const path of Object.keys(savedAdjust ?? {})) {
      if (!(path in adjust)) setImageAdjust(path, null);
    }
    onSave(draft);
  };

  /** Current tweak for the photo being tuned. */
  const tunedPath = shotsFor(draft, activeColour)[tuning];
  const tuned = (tunedPath && adjust[tunedPath]) || NO_ADJUST;
  const setTuned = (patch: Partial<ImageAdjust>) => {
    if (!tunedPath) return;
    setAdjust((m) => ({ ...m, [tunedPath]: { ...tuned, ...patch } }));
  };

  const colour = draft.colours[activeColour];
  const shots = colour?.images ?? [];

  return (
    <motion.div
      className="editor-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${product.name}`}
    >
      <motion.div
        className="editor-panel"
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <header className="editor-head">
          <div>
            <h2 className="editor-title">Edit product</h2>
            <div className="admin-piece-meta">
              {dirty ? "Unsaved changes" : "No changes yet"}
            </div>
          </div>
          <button className="cart-close-btn" onClick={onCancel} aria-label="Close">
            &times;
          </button>
        </header>

        <div className="editor-body">
          {/* ---------------- form ---------------- */}
          <div className="editor-form">
            <div className="form-group">
              <label>Name</label>
              <input
                value={draft.name}
                onChange={(e) => set("name", e.target.value)}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Price (GH₵)</label>
                <input
                  type="number"
                  value={draft.price}
                  onChange={(e) => set("price", Number(e.target.value) || 0)}
                />
              </div>
              <div className="form-group">
                <label>Compare-at (optional)</label>
                <input
                  type="number"
                  value={draft.compareAt ?? ""}
                  onChange={(e) =>
                    set(
                      "compareAt",
                      e.target.value ? Number(e.target.value) : undefined
                    )
                  }
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Stock</label>
                <input
                  type="number"
                  value={draft.stock}
                  onChange={(e) => set("stock", Number(e.target.value) || 0)}
                />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    set("category", e.target.value as Product["category"])
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Sizes (comma separated)</label>
              <input
                value={draft.sizes.join(", ")}
                onChange={(e) =>
                  set(
                    "sizes",
                    e.target.value.split(",").map((x) => x.trim()).filter(Boolean)
                  )
                }
              />
            </div>

            <div className="form-group">
              <label>Short description</label>
              <textarea
                rows={2}
                value={draft.desc}
                onChange={(e) => set("desc", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Details</label>
              <textarea
                rows={3}
                value={draft.details}
                onChange={(e) => set("details", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Highlights (one per line)</label>
              <textarea
                rows={4}
                value={draft.highlights.join("\n")}
                onChange={(e) =>
                  set(
                    "highlights",
                    e.target.value.split("\n").map((x) => x.trim()).filter(Boolean)
                  )
                }
              />
            </div>

            <div className="form-group">
              <label>Search tags (comma separated)</label>
              <input
                value={draft.tags.join(", ")}
                onChange={(e) =>
                  set(
                    "tags",
                    e.target.value.split(",").map((x) => x.trim()).filter(Boolean)
                  )
                }
              />
            </div>

            <label className="admin-check">
              <input
                type="checkbox"
                checked={!!draft.isNew}
                onChange={(e) => set("isNew", e.target.checked)}
              />
              Show in New Drops
            </label>

            {/* ---------------- colourways ---------------- */}
            <h3 className="checkout-section-title">Colourways &amp; photos</h3>

            <div className="colour-tabs">
              {draft.colours.map((c, i) => (
                <button
                  key={i}
                  className={`colour-tab${i === activeColour ? " active" : ""}`}
                  onClick={() => setActiveColour(i)}
                >
                  <span className="swatch-chip" style={{ background: c.hex }} />
                  {c.name}
                </button>
              ))}
              <button className="chip" onClick={addColour}>
                + Colour
              </button>
            </div>

            {colour && (
              <div className="colour-editor">
                <div className="form-row">
                  <div className="form-group">
                    <label>Colour name</label>
                    <input
                      value={colour.name}
                      onChange={(e) =>
                        setColour(activeColour, { name: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Garment / print colour</label>
                    <div className="hex-row">
                      <input
                        type="color"
                        value={colour.hex}
                        onChange={(e) =>
                          setColour(activeColour, { hex: e.target.value })
                        }
                        aria-label="Garment colour"
                      />
                      <input
                        type="color"
                        value={colour.ink}
                        onChange={(e) =>
                          setColour(activeColour, { ink: e.target.value })
                        }
                        aria-label="Print colour"
                      />
                    </div>
                  </div>
                </div>

                <label className="field-label">
                  <span>Photos — front and back</span>
                </label>
                <div className="shot-slots">
                  {([0, 1] as const).map((slot) => (
                    <div className="shot-slot" key={slot}>
                      <div className="shot-frame">
                        {shots[slot] ? (
                          <img src={shots[slot]} alt="" />
                        ) : (
                          <span>{slot === 0 ? "Front" : "Back"}</span>
                        )}
                      </div>
                      <button
                        className="link-btn"
                        onClick={() => setPicking(slot)}
                      >
                        {shots[slot] ? "Change" : "Choose"}
                      </button>
                      {shots[slot] && (
                        <button
                          className="link-btn"
                          onClick={() => assignImage(slot, null)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* ---- size & position ---- */}
                {shots.length > 0 && (
                  <div className="tune-block">
                    <div className="field-label">
                      <span>Size &amp; position</span>
                      <span>
                        {shots.length > 1 && (
                          <>
                            <button
                              className={`link-btn${tuning === 0 ? " on" : ""}`}
                              onClick={() => setTuning(0)}
                            >
                              Front
                            </button>
                            {" / "}
                            <button
                              className={`link-btn${tuning === 1 ? " on" : ""}`}
                              onClick={() => setTuning(1)}
                            >
                              Back
                            </button>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="tune-row">
                      <div className="tune-stage">
                        {tunedPath && (
                          <ProductImage src={tunedPath} adjust={tuned} />
                        )}
                        <span className="tune-guide-v" />
                        <span className="tune-guide-h" />
                      </div>

                      <div className="tune-sliders">
                        <label>
                          Size <b>{Math.round(tuned.scale * 100)}%</b>
                          <input
                            type="range" min={0.5} max={2} step={0.01}
                            value={tuned.scale}
                            onChange={(e) =>
                              setTuned({ scale: Number(e.target.value) })
                            }
                          />
                        </label>
                        <label>
                          Left / right <b>{tuned.x}%</b>
                          <input
                            type="range" min={-40} max={40} step={1}
                            value={tuned.x}
                            onChange={(e) => setTuned({ x: Number(e.target.value) })}
                          />
                        </label>
                        <label>
                          Up / down <b>{tuned.y}%</b>
                          <input
                            type="range" min={-40} max={40} step={1}
                            value={tuned.y}
                            onChange={(e) => setTuned({ y: Number(e.target.value) })}
                          />
                        </label>
                        <button
                          className="link-btn"
                          onClick={() =>
                            tunedPath &&
                            setAdjust((m) => {
                              const n = { ...m };
                              delete n[tunedPath];
                              return n;
                            })
                          }
                        >
                          Reset to centre
                        </button>
                        <div className="field-help">
                          The dashed lines mark the exact centre. Applies
                          everywhere this photo is shown.
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {picking !== null && (
                  <div className="image-picker">
                    <div className="picker-head">
                      <span>
                        Choose the {picking === 0 ? "front" : "back"} photo
                      </span>
                      <button className="link-btn" onClick={() => setPicking(null)}>
                        Close
                      </button>
                    </div>
                    <div className="picker-grid">
                      {PRODUCT_IMAGES.map((src) => (
                        <button
                          key={src}
                          className="picker-item"
                          onClick={() => assignImage(picking, src)}
                          title={src.split("/").pop()}
                        >
                          <img src={src} alt="" loading="lazy" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {draft.colours.length > 1 && (
                  <button
                    className="link-btn"
                    onClick={() => removeColour(activeColour)}
                  >
                    Remove this colourway
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ---------------- live preview ---------------- */}
          <aside className="editor-preview">
            <h3 className="summary-title">Preview</h3>
            <div className="admin-piece-meta" style={{ marginBottom: 14 }}>
              Exactly how it will appear in the shop
            </div>

            <div className="preview-card">
              <ProductCard product={draft} index={0} />
            </div>

            <h3 className="summary-title" style={{ marginTop: 24 }}>
              Product page
            </h3>
            <div className="preview-pdp">
              <div className="preview-hero">
                {shots[0] ? (
                  <ProductImage src={shots[0]} adjust={adjust[shots[0]]} />
                ) : (
                  <GarmentSwatch product={draft} colour={colour} size="hero" />
                )}
              </div>
              <div className="preview-meta">
                <div className="product-card-name">{draft.name || "—"}</div>
                <div className="product-card-price">
                  {formatPrice(draft.price)}
                  {draft.compareAt ? <s>{formatPrice(draft.compareAt)}</s> : null}
                </div>
                <div className="admin-piece-meta">
                  {draft.sizes.join(" · ") || "no sizes"}
                </div>
                <div className="admin-piece-meta">
                  {draft.colours.length} colourway
                  {draft.colours.length === 1 ? "" : "s"} ·{" "}
                  {draft.stock === 0
                    ? "sold out"
                    : `${draft.stock} in stock`}
                </div>
              </div>
            </div>
          </aside>
        </div>

        <footer className="editor-foot">
          {error && <div className="field-error">{error}</div>}
          <div className="checkout-actions" style={{ marginTop: 0 }}>
            <button className="btn-ghost" onClick={onCancel}>
              {dirty ? "Discard changes" : "Close"}
            </button>
            <button className="btn-primary" onClick={save} disabled={!dirty}>
              {dirty ? "Save changes" : "Nothing to save"}
            </button>
          </div>
        </footer>
      </motion.div>
    </motion.div>
  );
}
