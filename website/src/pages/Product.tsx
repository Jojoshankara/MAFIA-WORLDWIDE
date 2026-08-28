import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { findBySlug } from "../data/products";
import { formatPrice, useStore } from "../store/useStore";
import { useToast } from "../components/Toast";
import { Accordion, AccordionItem } from "../components/Accordion";
import ProductCard from "../components/ProductCard";
import ProductImage from "../components/ProductImage";
import GarmentSwatch from "../components/GarmentSwatch";
import { HeartIcon } from "../components/Icons";

/** Distance one Page Up / Page Down pans the reel, as a share of the viewport. */
const PAGE_STEP = 0.82;
/** Distance a single arrow press pans. */
const ARROW_STEP = 240;

export default function Product() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const catalog = useStore((s) => s.catalog);
  const product = findBySlug(catalog, slug);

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
  const reelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (product) {
      document.title = `${product.name} — MAFIA WORLDWIDE`;
      setSize(product.sizes.length === 1 ? product.sizes[0] : "");
      setColour(product.colours[0]?.name ?? "");
      setQty(1);
      setSizeError(false);
      markViewed(product.id);
    }
  }, [product, markViewed]);

  /* Smooth keyboard panning down the reel. The browser jumps instantly on
     Page Up/Down and arrows, which breaks the editorial feel, so we take
     those over — but never while someone is typing or using a control. */
  const onKey = useCallback((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (
      t &&
      (t.tagName === "INPUT" ||
        t.tagName === "TEXTAREA" ||
        t.tagName === "SELECT" ||
        t.isContentEditable)
    )
      return;

    const reel = reelRef.current;
    const page = (reel?.clientHeight ?? window.innerHeight) * PAGE_STEP;
    let delta = 0;
    if (e.key === "PageDown") delta = page;
    else if (e.key === "PageUp") delta = -page;
    else if (e.key === "ArrowDown") delta = ARROW_STEP;
    else if (e.key === "ArrowUp") delta = -ARROW_STEP;
    else return;

    /* Pan the reel while it still has travel in that direction; once it is
       at either end, hand the keys back to the page so the reader can carry
       on to the sections below instead of getting stuck. */
    if (reel) {
      const max = reel.scrollHeight - reel.clientHeight;
      const room =
        delta > 0 ? max - reel.scrollTop > 2 : reel.scrollTop > 2;
      if (room) {
        e.preventDefault();
        reel.scrollBy({ top: delta, behavior: "smooth" });
        return;
      }
    }

    e.preventDefault();
    window.scrollBy({ top: delta, behavior: "smooth" });
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onKey]);

  const activeColour = product?.colours.find((c) => c.name === colour);

  /* The reel shows the chosen colourway first, then the other colourways as
     further angles — an editorial run rather than a single hero shot. */
  const reel = useMemo(() => {
    if (!product) return [];
    const chosen = activeColour?.images ?? [];
    const others = product.colours
      .filter((c) => c.name !== colour)
      .flatMap((c) => c.images ?? []);
    const all = [...chosen, ...others];
    return all.length ? all : [];
  }, [product, activeColour, colour]);

  const related = useMemo(() => {
    if (!product) return [];
    const same = catalog.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const rest = catalog.filter(
      (p) => p.id !== product.id && p.category !== product.category
    );
    return [...same, ...rest].slice(0, 4);
  }, [product, catalog]);

  /* A few frames from across the catalog for the editorial grid. */
  const lookbook = useMemo(
    () =>
      catalog
        .filter((p) => p.id !== product?.id)
        .flatMap((p) => p.colours.flatMap((c) => c.images ?? []))
        .slice(0, 6),
    [catalog, product]
  );

  if (!product) {
    return (
      <div className="page-inner">
        <div className="empty-state">
          <div className="empty-title">Product not found</div>
          <div className="empty-sub">
            That piece may have sold out or moved to the archive.
          </div>
          <Link
            to="/shop/all"
            className="btn-primary"
            style={{ width: 220, lineHeight: "48px", textAlign: "center" }}
          >
            Browse all
          </Link>
        </div>
      </div>
    );
  }

  const wished = wishlist.includes(product.id);
  const onSale = !!product.compareAt && product.compareAt > product.price;
  const soldOut = product.stock === 0;
  const lowStock = product.stock > 0 && product.stock <= 15;

  const requireSize = () => {
    if (!size) {
      setSizeError(true);
      toast("Select a size first");
      return false;
    }
    return true;
  };

  return (
    <div className="pdp">
      {/* ================= three-column stage ================= */}
      <div className="pdp-stage">
        {/* ---- left: static product metadata ---- */}
        <aside className="pdp-col pdp-left">
          <div className="pdp-sticky">
            <button className="pdp-back" onClick={() => navigate(-1)}>
              &lt; Back
            </button>

            <h1 className="pdp-name">
              {product.name}
              {colour ? <span className="pdp-in-colour"> in {colour}</span> : null}
            </h1>

            <div className="pdp-fit">
              <span>Fit</span>
              <p>
                Cut boxy and relaxed. Between sizes, take the smaller one — the
                pattern already runs generous.
              </p>
            </div>

            <p className="pdp-editorial">{product.details || product.desc}</p>

            <div className="pdp-materials">
              <span>Materials</span>
              <ul>
                {product.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>

            <div className="pdp-meta-foot">
              <span>{product.category}</span>
              <span>{product.brand}</span>
            </div>
          </div>
        </aside>

        {/* ---- centre: the media reel ---- */}
        <div className="pdp-col pdp-reel" ref={reelRef}>
          {reel.length > 0 ? (
            reel.map((src, i) => (
              <motion.figure
                key={src + i}
                className="pdp-frame"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <ProductImage
                  src={src}
                  alt={`${product.name} — view ${i + 1}`}
                />
              </motion.figure>
            ))
          ) : (
            <figure className="pdp-frame">
              <GarmentSwatch
                product={product}
                colour={activeColour}
                size="hero"
              />
            </figure>
          )}
        </div>

        {/* ---- right: purchase panel ---- */}
        <aside className="pdp-col pdp-right">
          <div className="pdp-sticky">
            <div className="pdp-price-row">
              <span className="pdp-price-fig">{formatPrice(product.price)}</span>
              {onSale && <s>{formatPrice(product.compareAt!)}</s>}
            </div>
            <div className="pdp-tax">Tax included. Shipping at checkout.</div>

            <div className="stock-note">
              <span
                className={`stock-dot${soldOut ? " out" : lowStock ? " low" : ""}`}
              />
              {soldOut
                ? "Sold out"
                : lowStock
                ? `Only ${product.stock} left`
                : "In stock"}
            </div>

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
              <Link to="/sizing" style={{ textDecoration: "underline" }}>
                Size guide
              </Link>
            </div>
            <div className="pill-row">
              {product.sizes.map((sz) => (
                <button
                  key={sz}
                  className={`size-pill${size === sz ? " active" : ""}`}
                  onClick={() => {
                    setSize(sz);
                    setSizeError(false);
                  }}
                  style={sizeError ? { borderColor: "#b3261e" } : undefined}
                  aria-pressed={size === sz}
                >
                  {sz}
                </button>
              ))}
            </div>

            <div className="pdp-qty">
              <button
                className="qty-btn"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="qty-val">{qty}</span>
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
                if (!requireSize()) return;
                addToCart(product, size, colour, qty);
                toast("Added to cart");
              }}
            >
              {soldOut ? "Sold out" : "Add to cart"}
            </button>

            <button
              className="btn-ghost"
              disabled={soldOut}
              onClick={() => {
                if (!requireSize()) return;
                setBuyNow({
                  id: `${product.id}::${size}::${colour}`,
                  productId: product.id,
                  name: product.name,
                  price: product.price,
                  img: activeColour?.images?.[0] ?? product.img,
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
                toggleWishlist(product.id);
                toast(wished ? "Removed from wishlist" : "Saved to wishlist");
              }}
            >
              <span className="pdp-save-icon">
                <HeartIcon />
              </span>
              {wished ? "Saved" : "Save for later"}
            </button>

            <Accordion>
              <AccordionItem title="Details">{product.details}</AccordionItem>
              <AccordionItem title="Care">
                Cold wash inside out, hang dry, do not tumble. Wipe hardware and
                leather with a dry cloth and store away from direct sun.
              </AccordionItem>
              <AccordionItem title="Shipping &amp; Returns">
                Free shipping in Ghana over GH₵1,500. International delivery in
                5–10 business days. Unworn pieces can be returned within 14 days.
              </AccordionItem>
            </Accordion>
          </div>
        </aside>
      </div>

      {/* ================= below the stage ================= */}
      <div className="page-inner pdp-below">
        <h2 className="section-heading">You may like it</h2>
        <div className="product-grid">
          {related.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>

        {lookbook.length > 0 && (
          <>
            <h2 className="section-heading">Lookbook</h2>
            <div className="lookbook-grid">
              {lookbook.map((src, i) => (
                <motion.div
                  key={src + i}
                  className={`lookbook-tile${i % 5 === 0 ? " tall" : ""}`}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-8%" }}
                  transition={{
                    duration: 0.5,
                    delay: Math.min(i * 0.04, 0.25),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <ProductImage src={src} alt="" />
                </motion.div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
