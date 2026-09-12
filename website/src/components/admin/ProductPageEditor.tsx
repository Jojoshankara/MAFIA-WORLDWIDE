import { useMemo, useState } from "react";
import type { Product, ProductImage, ProductSpec, ProductVariant } from "../../types";
import { useStore } from "../../store/useStore";
import { useToast } from "../Toast";
import { CURRENCIES, currencySymbol } from "../../lib/currency";
import { uploadMedia } from "../../lib/mediaStorage";
import ProductPage from "../ProductPage";

/* ============================================================
   PRODUCT PAGE EDITOR
   Controls on the left, the actual page on the right.

   The preview is not a rendering of the draft that resembles the
   shop — it is `ProductPage`, the same component a customer gets,
   handed the draft instead of the saved product. So there is no
   version of "looks right in the editor, wrong on the site":
   if the preview is wrong, the page is wrong.

   Editing is done against a draft rather than the live product,
   because a page half-rewritten is not a page anyone should be
   able to buy from. Nothing reaches the shop until Save.
   ============================================================ */

const STANDARD_SIZES = ["S", "M", "L", "XL", "XXL"];

/** Move an item within a list, returning a new list. */
function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export default function ProductPageEditor({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const catalog = useStore((s) => s.catalog);
  const saveProductPage = useStore((s) => s.saveProductPage);
  const toast = useToast();

  const [draft, setDraft] = useState<Product>(() => normalise(product));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [section, setSection] = useState<
    "general" | "images" | "sizes" | "guide" | "care" | "recs"
  >("general");

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(normalise(product)),
    [draft, product]
  );

  const set = <K extends keyof Product>(key: K, value: Product[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await saveProductPage(draft);
      toast(`${draft.name} published`);
      onClose();
    } catch (err) {
      /* Said plainly and left on screen. The owner has just typed a
         page's worth of copy; "something went wrong" is not enough to
         know whether it is safe to close the editor. */
      setError(
        err instanceof Error && err.message
          ? `Not saved: ${err.message}`
          : "Not saved. The shop refused the change."
      );
    } finally {
      setSaving(false);
    }
  };

  /* ---------- images ---------- */
  const images = draft.images ?? [];
  const setImages = (next: ProductImage[]) => set("images", next);

  const addImage = async (file: File | undefined) => {
    if (!file || uploading) return;
    setUploading(true);
    setError(null);
    try {
      const { url } = await uploadMedia(file, "products");
      setImages([
        ...images,
        {
          id: `new-${Date.now()}`,
          url,
          alt: `${draft.name}`,
          focalX: 0.5,
          focalY: 0.5,
          scale: 1,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That image could not be uploaded.");
    } finally {
      setUploading(false);
    }
  };

  const patchImage = (i: number, patch: Partial<ProductImage>) =>
    setImages(images.map((img, n) => (n === i ? { ...img, ...patch } : img)));

  /* ---------- sizes ---------- */
  const variants = draft.variants ?? [];
  const setVariants = (next: ProductVariant[]) => set("variants", next);

  const toggleSize = (sizeName: string) => {
    const existing = variants.find((v) => v.size === sizeName);
    if (existing) {
      setVariants(variants.filter((v) => v.size !== sizeName));
    } else {
      setVariants([...variants, { size: sizeName, visible: true, inStock: true }]);
    }
  };

  const patchVariant = (i: number, patch: Partial<ProductVariant>) =>
    setVariants(variants.map((v, n) => (n === i ? { ...v, ...patch } : v)));

  /* ---------- specs ---------- */
  const specs = draft.specs ?? [];
  const setSpecs = (next: ProductSpec[]) => set("specs", next);

  /* ---------- recommendations ---------- */
  const recs = draft.recommendations ?? [];
  const setRecs = (next: string[]) => set("recommendations", next.slice(0, 6));
  const byId = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);

  return (
    <div className="ppe">
      <div className="ppe-bar">
        <div>
          <div className="ppe-title">{draft.name}</div>
          <div className="admin-piece-meta">
            Editing the customer's page. {dirty ? "Unsaved changes." : "No changes yet."}
          </div>
        </div>
        <div className="ppe-bar-actions">
          <button className="chip" onClick={onClose} disabled={saving}>
            {dirty ? "Discard" : "Close"}
          </button>
          <button
            className="btn-primary ppe-save"
            onClick={() => void save()}
            disabled={saving || !dirty}
          >
            {saving ? "Publishing…" : "Publish"}
          </button>
        </div>
      </div>

      {error && (
        <div className="save-indicator is-error" role="alert">
          {error}
        </div>
      )}

      <div className="ppe-split">
        {/* ================= controls ================= */}
        <div className="ppe-controls">
          <div className="ppe-tabs" role="tablist" aria-label="What to edit">
            {(
              [
                ["general", "General"],
                ["images", `Images (${images.length})`],
                ["sizes", `Sizes (${variants.length})`],
                ["guide", "Size guide"],
                ["care", "Care"],
                ["recs", `You may like (${recs.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={section === key}
                className={`filter-key${section === key ? " active" : ""}`}
                onClick={() => setSection(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {/* ---------- general ---------- */}
          {section === "general" && (
            <div className="ppe-fields">
              <Field label="Product title">
                <input
                  className="admin-input"
                  value={draft.name}
                  onChange={(e) => set("name", e.target.value)}
                />
              </Field>

              <div className="form-row">
                <Field label="Price">
                  <input
                    className="admin-input"
                    type="number"
                    min={0}
                    step="0.01"
                    value={draft.price}
                    onChange={(e) => set("price", Number(e.target.value) || 0)}
                  />
                </Field>
                <Field label="Currency">
                  <select
                    className="admin-input"
                    value={draft.currency ?? "GHS"}
                    onChange={(e) =>
                      set("currency", e.target.value as Product["currency"])
                    }
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c} · {currencySymbol(c)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="form-row">
                <Field label="Category">
                  <select
                    className="admin-input"
                    value={draft.category}
                    onChange={(e) =>
                      set("category", e.target.value as Product["category"])
                    }
                  >
                    {["apparel", "headwear", "accessories", "archive"].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Back link" help="Where “< Back” goes.">
                  <input
                    className="admin-input"
                    placeholder="/shop/all"
                    value={draft.backLink ?? ""}
                    onChange={(e) => set("backLink", e.target.value || undefined)}
                  />
                </Field>
              </div>

              <div className="form-row">
                <Field label="Model height" help="e.g. 6'0&quot;">
                  <input
                    className="admin-input"
                    value={draft.modelHeight ?? ""}
                    onChange={(e) => set("modelHeight", e.target.value || undefined)}
                  />
                </Field>
                <Field label="Sample size" help="The size the model wears.">
                  <input
                    className="admin-input"
                    value={draft.sampleSize ?? ""}
                    onChange={(e) => set("sampleSize", e.target.value || undefined)}
                  />
                </Field>
              </div>

              <Field label="Editorial description">
                <textarea
                  className="admin-input"
                  rows={5}
                  value={draft.details}
                  onChange={(e) => set("details", e.target.value)}
                />
              </Field>

              <div className="ppe-list-head">
                <span className="field-label-text">Technical specifications</span>
                <button
                  className="chip"
                  onClick={() => setSpecs([...specs, { label: "", value: "" }])}
                >
                  Add row
                </button>
              </div>
              {specs.length === 0 && (
                <p className="admin-side-note">
                  None yet — the page falls back to the highlights list.
                </p>
              )}
              {specs.map((spec, i) => (
                <div className="ppe-row" key={i}>
                  <input
                    className="admin-input"
                    placeholder="Label"
                    aria-label={`Specification ${i + 1} label`}
                    value={spec.label}
                    onChange={(e) =>
                      setSpecs(
                        specs.map((s, n) =>
                          n === i ? { ...s, label: e.target.value } : s
                        )
                      )
                    }
                  />
                  <input
                    className="admin-input"
                    placeholder="Value"
                    aria-label={`Specification ${i + 1} value`}
                    value={spec.value}
                    onChange={(e) =>
                      setSpecs(
                        specs.map((s, n) =>
                          n === i ? { ...s, value: e.target.value } : s
                        )
                      )
                    }
                  />
                  <Reorder
                    onUp={() => setSpecs(move(specs, i, i - 1))}
                    onDown={() => setSpecs(move(specs, i, i + 1))}
                    onDelete={() => setSpecs(specs.filter((_, n) => n !== i))}
                    label={`specification ${i + 1}`}
                  />
                </div>
              ))}
            </div>
          )}

          {/* ---------- images ---------- */}
          {section === "images" && (
            <div className="ppe-fields">
              <Field
                label="Add a photograph"
                help="PNG, JPG or WebP. A transparent cutout floats best on the page."
              >
                <input
                  type="file"
                  className="admin-file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  disabled={uploading}
                  onChange={(e) => void addImage(e.target.files?.[0])}
                />
                {uploading && <div className="field-help">Uploading…</div>}
              </Field>

              {images.length === 0 && (
                <p className="admin-side-note">
                  No sequence yet, so the page falls back to the colourway
                  photographs.
                </p>
              )}

              {images.map((img, i) => (
                <div className="ppe-image" key={img.id}>
                  <div className="ppe-image-thumb">
                    <img src={img.url} alt="" />
                    <span className="ppe-image-n">{i + 1}</span>
                  </div>
                  <div className="ppe-image-fields">
                    <input
                      className="admin-input"
                      placeholder="Alt text — what this shows"
                      aria-label={`Image ${i + 1} alt text`}
                      value={img.alt}
                      onChange={(e) => patchImage(i, { alt: e.target.value })}
                    />
                    <div className="ppe-sliders">
                      <Slider
                        label="Focal X"
                        value={img.focalX}
                        min={0}
                        max={1}
                        step={0.01}
                        onChange={(v) => patchImage(i, { focalX: v })}
                      />
                      <Slider
                        label="Focal Y"
                        value={img.focalY}
                        min={0}
                        max={1}
                        step={0.01}
                        onChange={(v) => patchImage(i, { focalY: v })}
                      />
                      <Slider
                        label="Scale"
                        value={img.scale}
                        min={0.5}
                        max={2}
                        step={0.01}
                        onChange={(v) => patchImage(i, { scale: v })}
                      />
                    </div>
                  </div>
                  <Reorder
                    onUp={() => setImages(move(images, i, i - 1))}
                    onDown={() => setImages(move(images, i, i + 1))}
                    onDelete={() => setImages(images.filter((_, n) => n !== i))}
                    label={`image ${i + 1}`}
                  />
                </div>
              ))}
            </div>
          )}

          {/* ---------- sizes ---------- */}
          {section === "sizes" && (
            <div className="ppe-fields">
              <p className="admin-side-note">
                <strong>Visible</strong> is whether the size is offered at all.
                <strong> In stock</strong> is whether it can be bought today — a
                sold-out size still shows, struck through, so a customer knows it
                exists and comes back for it.
              </p>

              <div className="ppe-list-head">
                <span className="field-label-text">Sizes offered</span>
                <div className="ppe-size-add">
                  {STANDARD_SIZES.filter(
                    (s) => !variants.some((v) => v.size === s)
                  ).map((s) => (
                    <button key={s} className="chip" onClick={() => toggleSize(s)}>
                      + {s}
                    </button>
                  ))}
                </div>
              </div>

              {variants.length === 0 && (
                <p className="admin-side-note">
                  No sizes yet. The page will say “One size”.
                </p>
              )}

              {variants.map((v, i) => (
                <div className="ppe-variant" key={v.size}>
                  <span className="ppe-variant-size">{v.size}</span>
                  <label className="admin-check">
                    <input
                      type="checkbox"
                      checked={v.visible}
                      onChange={(e) => patchVariant(i, { visible: e.target.checked })}
                    />
                    Visible
                  </label>
                  <label className="admin-check">
                    <input
                      type="checkbox"
                      checked={v.inStock}
                      onChange={(e) => patchVariant(i, { inStock: e.target.checked })}
                    />
                    In stock
                  </label>
                  <Reorder
                    onUp={() => setVariants(move(variants, i, i - 1))}
                    onDown={() => setVariants(move(variants, i, i + 1))}
                    onDelete={() => toggleSize(v.size)}
                    label={`size ${v.size}`}
                  />
                </div>
              ))}
            </div>
          )}

          {/* ---------- size guide ---------- */}
          {section === "guide" && (
            <SizeGuideEditor
              draft={draft}
              set={set}
              sizes={variants.map((v) => v.size)}
            />
          )}

          {/* ---------- care ---------- */}
          {section === "care" && (
            <div className="ppe-fields">
              {(
                [
                  ["composition", "Fabric composition"],
                  ["washing", "Washing"],
                  ["drying", "Drying"],
                  ["ironing", "Ironing"],
                  ["other", "Anything else"],
                ] as const
              ).map(([key, label]) => (
                <Field label={label} key={key}>
                  <textarea
                    className="admin-input"
                    rows={2}
                    value={draft.care?.[key] ?? ""}
                    onChange={(e) =>
                      set("care", {
                        composition: "",
                        washing: "",
                        drying: "",
                        ironing: "",
                        other: "",
                        ...draft.care,
                        [key]: e.target.value,
                      })
                    }
                  />
                </Field>
              ))}
            </div>
          )}

          {/* ---------- recommendations ---------- */}
          {section === "recs" && (
            <div className="ppe-fields">
              <p className="admin-side-note">
                Up to six. Leave empty and the page picks by category, which is
                what it did before there was a choice.
              </p>

              {recs.map((id, i) => (
                <div className="ppe-variant" key={id}>
                  <span className="ppe-variant-size">{i + 1}</span>
                  <span className="ppe-rec-name">
                    {byId.get(id)?.name ?? "(removed from the shop)"}
                  </span>
                  <Reorder
                    onUp={() => setRecs(move(recs, i, i - 1))}
                    onDown={() => setRecs(move(recs, i, i + 1))}
                    onDelete={() => setRecs(recs.filter((_, n) => n !== i))}
                    label={`recommendation ${i + 1}`}
                  />
                </div>
              ))}

              {recs.length < 6 && (
                <Field label="Add a piece">
                  <select
                    className="admin-input"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setRecs([...recs, e.target.value]);
                    }}
                  >
                    <option value="">Choose…</option>
                    {catalog
                      .filter((p) => p.id !== draft.id && !recs.includes(p.id))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </Field>
              )}
            </div>
          )}
        </div>

        {/* ================= the actual page ================= */}
        <div className="ppe-preview">
          <div className="ppe-preview-label">
            Live preview — this is the customer's page
          </div>
          <div className="ppe-preview-frame">
            <ProductPage product={draft} preview />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- the size chart editor ---------- */
function SizeGuideEditor({
  draft,
  set,
  sizes,
}: {
  draft: Product;
  set: <K extends keyof Product>(k: K, v: Product[K]) => void;
  sizes: string[];
}) {
  const guide = draft.sizeGuide ?? { notes: "", columns: [], rows: [] };
  const update = (patch: Partial<typeof guide>) =>
    set("sizeGuide", { ...guide, ...patch });

  return (
    <div className="ppe-fields">
      <Field label="Sizing notes">
        <textarea
          className="admin-input"
          rows={3}
          value={guide.notes}
          onChange={(e) => update({ notes: e.target.value })}
        />
      </Field>

      <div className="ppe-list-head">
        <span className="field-label-text">Measurements</span>
        <button
          className="chip"
          onClick={() =>
            update({
              columns: [...guide.columns, ""],
              rows: guide.rows.map((r) => ({ ...r, values: [...r.values, ""] })),
            })
          }
        >
          Add measurement
        </button>
      </div>

      <div className="ppe-row">
        {guide.columns.map((c, i) => (
          <input
            key={i}
            className="admin-input"
            placeholder="e.g. Chest"
            aria-label={`Measurement ${i + 1} name`}
            value={c}
            onChange={(e) =>
              update({
                columns: guide.columns.map((x, n) =>
                  n === i ? e.target.value : x
                ),
              })
            }
          />
        ))}
        {guide.columns.length > 0 && (
          <button
            className="chip"
            aria-label="Remove the last measurement"
            onClick={() =>
              update({
                columns: guide.columns.slice(0, -1),
                rows: guide.rows.map((r) => ({
                  ...r,
                  values: r.values.slice(0, -1),
                })),
              })
            }
          >
            −
          </button>
        )}
      </div>

      <div className="ppe-list-head">
        <span className="field-label-text">Rows</span>
        <button
          className="chip"
          disabled={!sizes.length}
          onClick={() => {
            const next = sizes.find(
              (s) => !guide.rows.some((r) => r.size === s)
            );
            if (next)
              update({
                rows: [
                  ...guide.rows,
                  { size: next, values: guide.columns.map(() => "") },
                ],
              });
          }}
        >
          Add size row
        </button>
      </div>

      {guide.rows.map((row, ri) => (
        <div className="ppe-row" key={row.size}>
          <span className="ppe-variant-size">{row.size}</span>
          {guide.columns.map((_, ci) => (
            <input
              key={ci}
              className="admin-input"
              aria-label={`${row.size} ${guide.columns[ci] || `measurement ${ci + 1}`}`}
              value={row.values[ci] ?? ""}
              onChange={(e) =>
                update({
                  rows: guide.rows.map((r, n) =>
                    n === ri
                      ? {
                          ...r,
                          values: Object.assign([...r.values], {
                            [ci]: e.target.value,
                          }),
                        }
                      : r
                  ),
                })
              }
            />
          ))}
          <button
            className="chip"
            aria-label={`Remove the ${row.size} row`}
            onClick={() =>
              update({ rows: guide.rows.filter((_, n) => n !== ri) })
            }
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

/* ---------- small shared bits ---------- */
function Field({
  label,
  help,
  children,
}: {
  label: string;
  help?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="ppe-field">
      <span className="field-label-text">{label}</span>
      {children}
      {help && <span className="field-help">{help}</span>}
    </label>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="ppe-slider">
      <span>
        {label} <b>{value.toFixed(2)}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

/** Up, down and delete. Buttons rather than drag alone, so the
    keyboard can reorder too — a drag handle is not reachable by Tab. */
function Reorder({
  onUp,
  onDown,
  onDelete,
  label,
}: {
  onUp: () => void;
  onDown: () => void;
  onDelete: () => void;
  label: string;
}) {
  return (
    <div className="ppe-reorder">
      <button className="chip" onClick={onUp} aria-label={`Move ${label} up`}>
        ↑
      </button>
      <button className="chip" onClick={onDown} aria-label={`Move ${label} down`}>
        ↓
      </button>
      <button className="chip" onClick={onDelete} aria-label={`Remove ${label}`}>
        ✕
      </button>
    </div>
  );
}

/** Fill in the lists the editor always wants to work with. */
function normalise(p: Product): Product {
  return {
    ...p,
    currency: p.currency ?? "GHS",
    specs: p.specs ?? [],
    images: p.images ?? [],
    variants:
      p.variants ??
      p.sizes.map((size) => ({ size, visible: true, inStock: p.stock > 0 })),
    recommendations: p.recommendations ?? [],
    sizeGuide: p.sizeGuide ?? { notes: "", columns: [], rows: [] },
    care: p.care ?? {
      composition: "",
      washing: "",
      drying: "",
      ironing: "",
      other: "",
    },
  };
}
