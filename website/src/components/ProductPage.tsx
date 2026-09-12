import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import type { Product, ProductVariant } from "../types";
import { useStore } from "../store/useStore";
import { formatMoney } from "../lib/currency";
import { useToast } from "./Toast";
import ProductImage from "./ProductImage";
import GarmentSwatch from "./GarmentSwatch";
import { HeartIcon } from "./Icons";
import Drawer from "./Drawer";

/* ============================================================
   THE PRODUCT DETAIL PAGE
   One component, rendered twice: by the shop for a customer, and
   by the owner panel against an unsaved draft.

   That is the whole point of it living here rather than in the
   route. A preview built as its own component is a second page
   that only looks like the first, and the two drift — the owner
   ends up approving something the customer never sees. Given the
   same product, this renders the same page, so the preview is
   not a likeness of the page. It is the page.

   `preview` changes nothing about how it looks. It only stops the
   buttons doing things that make no sense on a draft: adding a
   half-edited product to a real cart, or navigating the owner
   away from the editor.
   ============================================================ */

interface ProductPageProps {
  product: Product;
  /** Rendered inside the owner panel against a draft. */
  preview?: boolean;
}

/** Sizes a customer may actually choose, in the owner's order. */
function offeredSizes(product: Product): ProductVariant[] {
  if (product.variants?.length) {
    return product.variants.filter((v) => v.visible);
  }
  /* A product saved before sizes became rows. Its `sizes` array is all
     the shop knows, and product-level stock is the only stock signal. */
  return product.sizes.map((size) => ({
    size,
    visible: true,
    inStock: product.stock > 0,
  }));
}

export default function ProductPage({ product, preview }: ProductPageProps) {
  const navigate = useNavigate();
  const catalog = useStore((s) => s.catalog);
  const addToCart = useStore((s) => s.addToCart);
  const setBuyNow = useStore((s) => s.setBuyNow);
  const wishlist = useStore((s) => s.wishlist);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const markViewed = useStore((s) => s.markViewed);
  const toast = useToast();

  const [size, setSize] = useState("");
  const [colour, setColour] = useState("");
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [drawer, setDrawer] = useState<"size" | "care" | null>(null);

  const sizes = useMemo(() => offeredSizes(product), [product]);
  const currency = product.currency ?? "GHS";

  /* The garment is sold out when nothing the owner is offering is in
     stock — not when a single count on the product reaches zero, which
     used to let a customer order a size that had gone. */
  const soldOut = sizes.length > 0 && sizes.every((v) => !v.inStock);

  useEffect(() => {
    setColour(product.colours[0]?.name ?? "");
    setQty(1);
    setSizeError(false);
    /* Preselect only when there is no choice to make. */
    const sellable = sizes.filter((v) => v.inStock);
    setSize(sellable.length === 1 ? sellable[0].size : "");
  }, [product.id, product.colours, sizes]);

  useEffect(() => {
    if (preview) return;
    window.scrollTo(0, 0);
    document.title = `${product.name} — MΛFIΛ`;
    markViewed(product.id);
  }, [product.id, product.name, markViewed, preview]);

  const activeColour = product.colours.find((c) => c.name === colour);

  /* What the chosen colour looks like, in this order:

       1. the photographs of that colourway, when it has its own
       2. the owner's curated sequence for the product
       3. nothing, and the drawn swatch stands in

     The colourway has to come first or the swatches do nothing. The
     product-level sequence was seeded from every colourway at once, so
     preferring it meant a customer picking Black was shown the brown
     cap first and then the black one — the selection had no effect on
     what they were looking at. */
  const reel = useMemo(() => {
    const own = activeColour?.images ?? [];
    if (own.length) {
      return own.map((url, i) => ({
        id: `${colour}-${url}-${i}`,
        url,
        alt: `${product.name} in ${colour} — view ${i + 1}`,
        focalX: 0.5,
        focalY: 0.5,
        scale: 1,
      }));
    }

    /* No photographs of this colour. The owner's sequence is the next
       best thing — but only when no colourway has its own, otherwise it
       would show the other colours instead of the one selected. */
    const anyColourHasPhotos = product.colours.some((c) => c.images?.length);
    if (!anyColourHasPhotos && product.images?.length) return product.images;

    return [];
  }, [product, activeColour, colour]);

  /* The owner's picks, in their order. Falling back to category keeps
     the section populated for a product nobody has curated yet. */
  const recommendations = useMemo(() => {
    const byId = new Map(catalog.map((p) => [p.id, p]));
    const chosen = (product.recommendations ?? [])
      .map((id) => byId.get(id))
      .filter((p): p is Product => Boolean(p) && p!.id !== product.id);
    if (chosen.length) return chosen.slice(0, 6);

    const same = catalog.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const rest = catalog.filter(
      (p) => p.id !== product.id && p.category !== product.category
    );
    return [...same, ...rest].slice(0, 3);
  }, [product, catalog]);

  const wished = wishlist.includes(product.id);
  const onSale = !!product.compareAt && product.compareAt > product.price;

  const requireSize = () => {
    if (!size) {
      setSizeError(true);
      toast("Select a size first");
      return false;
    }
    return true;
  };

  const guard = () => {
    if (preview) {
      toast("This is a preview — publish to sell it");
      return true;
    }
    return false;
  };

  const fitLine = [
    product.modelHeight && `Model is ${product.modelHeight}`,
    product.sampleSize && `wearing size ${product.sampleSize}`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`pdp${preview ? " is-preview" : ""}`}>
      <div className="pdp-stage">
        {/* ---------- left: what the garment is ---------- */}
        <aside className="pdp-col pdp-left">
          <div className="pdp-sticky">
            <button
              className="pdp-back"
              onClick={() => {
                if (preview) return;
                if (product.backLink) navigate(product.backLink);
                else navigate(-1);
              }}
            >
              &lt; Back
            </button>

            <h1 className="pdp-name">
              {product.name}
              {colour ? <span className="pdp-in-colour"> in {colour}</span> : null}
            </h1>

            {fitLine && <p className="pdp-fit-line">{fitLine}</p>}

            {(product.details || product.desc) && (
              <p className="pdp-editorial">{product.details || product.desc}</p>
            )}

            {/* The stacked specification list used to sit here — one
                line per material, run down the column. It read as a
                spec sheet rather than as editorial copy, so it is gone.
                What a garment is made of belongs in the description
                and in the care drawer, both of which the owner edits;
                nothing has been deleted from the product, only from
                this column. */}

            <div className="pdp-meta-foot">
              <span>{product.category}</span>
              <span>{product.brand}</span>
            </div>
          </div>
        </aside>

        {/* ---------- centre: the garment ---------- */}
        <div className="pdp-col pdp-reel">
          {reel.length > 0 ? (
            reel.map((img, i) => (
              <motion.figure
                key={img.id}
                className="pdp-frame"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <ProductImage
                  src={img.url}
                  alt={img.alt || `${product.name} — view ${i + 1}`}
                  /* The first frame is what the page opens on, so it is
                     fetched straight away; the rest wait until they are
                     near the viewport. */
                  eager={i === 0}
                  style={{
                    objectPosition: `${img.focalX * 100}% ${img.focalY * 100}%`,
                    transform: img.scale !== 1 ? `scale(${img.scale})` : undefined,
                  }}
                />
              </motion.figure>
            ))
          ) : (
            <figure className="pdp-frame">
              <GarmentSwatch product={product} colour={activeColour} size="hero" />
            </figure>
          )}
        </div>

        {/* ---------- right: buying it ---------- */}
        <aside className="pdp-col pdp-right">
          <div className="pdp-sticky">
            <div className="pdp-price-row">
              <span className="pdp-price-fig">
                {formatMoney(product.price, currency)}
              </span>
              {onSale && <s>{formatMoney(product.compareAt!, currency)}</s>}
            </div>
            <div className="pdp-tax">Tax included. Shipping at checkout.</div>

            {product.colours.length > 1 && (
              <>
                <div className="field-label">
                  <span>Colour</span>
                  <span style={{ opacity: 0.7 }}>{colour}</span>
                </div>
                <div className="pill-row">
                  {product.colours.map((c) => (
                    <button
                      key={c.name}
                      className={`swatch-btn${colour === c.name ? " active" : ""}`}
                      onClick={() => setColour(c.name)}
                      aria-pressed={colour === c.name}
                    >
                      <span
                        className="swatch-chip"
                        style={{ background: c.hex }}
                        aria-hidden="true"
                      />
                      {c.name}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="field-label">
              <span>Size</span>
              <button
                className="pdp-util-link"
                onClick={() => setDrawer("size")}
                aria-haspopup="dialog"
              >
                Size guide <span aria-hidden="true">↗</span>
              </button>
            </div>

            {sizes.length > 0 ? (
              <div className="pill-row" role="group" aria-label="Choose a size">
                {sizes.map((v) => (
                  <button
                    key={v.size}
                    className={`size-pill${size === v.size ? " active" : ""}${
                      v.inStock ? "" : " is-out"
                    }`}
                    onClick={() => {
                      setSize(v.size);
                      setSizeError(false);
                    }}
                    disabled={!v.inStock}
                    aria-pressed={size === v.size}
                    /* Struck through is a colour-free signal, and this
                       says the same thing to a screen reader. */
                    aria-label={
                      v.inStock ? v.size : `${v.size} — sold out`
                    }
                  >
                    {v.size}
                  </button>
                ))}
              </div>
            ) : (
              <p className="pdp-tax">One size.</p>
            )}

            {sizeError && (
              <p className="field-error" role="alert">
                Select a size to continue.
              </p>
            )}

            <div className="pdp-qty" role="group" aria-label="Quantity">
              <button
                className="qty-btn"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="qty-val" aria-live="polite">
                {qty}
              </span>
              <button
                className="qty-btn"
                onClick={() => setQty((q) => Math.min(q + 1, 10))}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <button
              className="btn-primary pdp-cta"
              disabled={soldOut}
              onClick={() => {
                if (guard()) return;
                if (!requireSize()) return;
                addToCart(product, size, colour, qty);
                toast("Added to bag");
              }}
            >
              <BagIcon />
              {soldOut ? "Sold out" : "Add to bag"}
            </button>

            <button
              className="btn-ghost"
              disabled={soldOut}
              onClick={() => {
                if (guard()) return;
                if (!requireSize()) return;
                setBuyNow({
                  id: `${product.id}::${size}::${colour}`,
                  productId: product.id,
                  name: product.name,
                  price: product.price,
                  img: product.images?.[0]?.url ?? activeColour?.images?.[0] ?? product.img,
                  size,
                  colour,
                  quantity: qty,
                  slug: product.slug,
                });
                navigate("/checkout?mode=buynow");
              }}
            >
              Buy it now
            </button>

            <button
              className="pdp-save"
              onClick={() => {
                if (guard()) return;
                toggleWishlist(product.id);
                toast(wished ? "Removed from wishlist" : "Saved to wishlist");
              }}
              aria-pressed={wished}
            >
              <span className="pdp-save-icon">
                <HeartIcon />
              </span>
              {wished ? "Saved" : "Save for later"}
            </button>

            <div className="pdp-utils">
              <button
                className="pdp-util-link"
                onClick={() => setDrawer("care")}
                aria-haspopup="dialog"
              >
                Care instructions <span aria-hidden="true">↘</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* ---------- you may like it ---------- */}
      {recommendations.length > 0 && (
        <section className="page-inner pdp-below">
          <h2 className="section-heading">You may like it</h2>
          <div className="rec-grid">
            {recommendations.map((p, i) => (
              <Recommendation key={p.id} product={p} index={i} preview={preview} />
            ))}
          </div>
        </section>
      )}

      <Drawer
        open={drawer === "size"}
        onClose={() => setDrawer(null)}
        title="Size guide"
      >
        <SizeGuideBody product={product} />
      </Drawer>

      <Drawer
        open={drawer === "care"}
        onClose={() => setDrawer(null)}
        title="Care instructions"
      >
        <CareBody product={product} />
      </Drawer>
    </div>
  );
}

/* ---------- the size chart ---------- */
function SizeGuideBody({ product }: { product: Product }) {
  const guide = product.sizeGuide;
  if (!guide || !guide.rows.length) {
    return (
      <p className="drawer-prose">
        Measurements for this piece have not been published yet. Between sizes,
        take the smaller one — the pattern already runs generous.
      </p>
    );
  }
  return (
    <>
      {guide.notes && <p className="drawer-prose">{guide.notes}</p>}
      <div className="drawer-table-wrap">
        <table className="drawer-table">
          <caption className="sr-only">
            Measurements for {product.name}, in centimetres
          </caption>
          <thead>
            <tr>
              <th scope="col">Size</th>
              {guide.columns.map((c) => (
                <th scope="col" key={c}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {guide.rows.map((row) => (
              <tr key={row.size}>
                <th scope="row">{row.size}</th>
                {guide.columns.map((_, i) => (
                  <td key={i}>{row.values[i] ?? "—"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------- how to look after it ---------- */
function CareBody({ product }: { product: Product }) {
  const care = product.care;
  const lines = care
    ? ([
        ["Composition", care.composition],
        ["Washing", care.washing],
        ["Drying", care.drying],
        ["Ironing", care.ironing],
        ["Also", care.other],
      ] as const).filter(([, v]) => v && v.trim())
    : [];

  if (!lines.length) {
    return (
      <p className="drawer-prose">
        Cold wash inside out, hang dry, do not tumble. Wipe hardware with a dry
        cloth and store away from direct sun.
      </p>
    );
  }
  return (
    <dl className="drawer-defs">
      {lines.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- one recommendation ----------
   Frameless on purpose: no card, no panel, no border. The garment
   is a cutout sitting on the page, exactly as it does in the shop
   grid, so the two sections read as the same shop. */
function Recommendation({
  product,
  index,
  preview,
}: {
  product: Product;
  index: number;
  preview?: boolean;
}) {
  const wishlist = useStore((s) => s.wishlist);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const toast = useToast();
  const wished = wishlist.includes(product.id);
  const hero = product.images?.[0]?.url ?? product.colours[0]?.images?.[0] ?? product.img;
  const colours = product.colours.length;

  const body = (
    <>
      <div className="rec-media">
        {product.isNew && <span className="rec-new">New</span>}
        <button
          className="rec-wish"
          aria-label={
            wished
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={wished}
          onClick={(e) => {
            e.preventDefault();
            if (preview) return;
            toggleWishlist(product.id);
            toast(wished ? "Removed from wishlist" : "Saved to wishlist");
          }}
        >
          <HeartIcon filled={wished} />
        </button>
        {hero ? (
          <ProductImage src={hero} alt={product.name} />
        ) : (
          <GarmentSwatch product={product} colour={product.colours[0]} />
        )}
      </div>
      <div className="rec-info">
        <div className="rec-name">{product.name}</div>
        <div className="rec-meta">
          {product.category} · {colours} {colours === 1 ? "colour" : "colours"}
        </div>
        <div className="rec-dots" aria-hidden="true">
          {product.colours.slice(0, 4).map((c) => (
            <span key={c.name} style={{ background: c.hex }} />
          ))}
        </div>
        <div className="rec-price">
          {formatMoney(product.price, product.currency ?? "GHS")}
        </div>
      </div>
    </>
  );

  return (
    <motion.div
      className="rec-item"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8%" }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.05, 0.3) }}
    >
      {preview ? (
        <div className="rec-link">{body}</div>
      ) : (
        <Link to={`/product/${product.slug}`} className="rec-link">
          {body}
        </Link>
      )}
    </motion.div>
  );
}

function BagIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M6 7h12l1 13H5L6 7Z" />
      <path d="M9 7a3 3 0 0 1 6 0" />
    </svg>
  );
}
