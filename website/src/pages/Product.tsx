import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { findBySlug } from "../data/products";
import { formatPrice, useStore } from "../store/useStore";
import { useToast } from "../components/Toast";
import { Accordion, AccordionItem } from "../components/Accordion";
import ProductCard from "../components/ProductCard";
import { HeartIcon } from "../components/Icons";
import GarmentSwatch from "../components/GarmentSwatch";
import ProductImage from "../components/ProductImage";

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

  const [size, setSize] = useState<string>("");
  const [colour, setColour] = useState<string>("");
  /** Which photo of the selected colourway is showing (0 = front). */
  const [shot, setShot] = useState(0);
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (product) {
      document.title = `${product.name} — MAFIA WORLDWIDE`;
      setSize(product.sizes.length === 1 ? product.sizes[0] : "");
      setColour(product.colours[0]?.name ?? "");
      setShot(0);
      setQty(1);
      setSizeError(false);
      markViewed(product.id);
    }
  }, [product, markViewed]);

  const related = useMemo(() => {
    if (!product) return [];
    const sameCategory = catalog.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const rest = catalog.filter(
      (p) => p.id !== product.id && p.category !== product.category
    );
    return [...sameCategory, ...rest].slice(0, 4);
  }, [product, catalog]);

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

  const activeColour = product.colours.find((c) => c.name === colour);
  const shots = activeColour?.images ?? (product.img ? [product.img] : []);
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
    <div className="page-inner">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={`/shop/${product.category}`}>{product.category}</Link>
        <span>/</span>
        <span>{product.name}</span>
      </div>

      <div className="pdp-layout">
        <motion.div
          className="pdp-gallery"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="pdp-main-image">
            {shots.length > 0 ? (
              <ProductImage
                src={shots[Math.min(shot, shots.length - 1)]}
                alt={`${product.name} in ${colour}${
                  shot === 1 ? " — back" : ""
                }`}
              />
            ) : (
              <GarmentSwatch
                product={product}
                colour={activeColour}
                size="hero"
              />
            )}
          </div>

          {/* One thumbnail per photo of the selected colourway. */}
          {shots.length > 1 && (
            <div className="pdp-thumbs">
              {shots.map((src, i) => (
                <button
                  key={src}
                  className={`pdp-thumb${shot === i ? " active" : ""}`}
                  onClick={() => setShot(i)}
                  aria-label={i === 0 ? "Front view" : "Back view"}
                  aria-pressed={shot === i}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          className="pdp-info"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="pdp-brand">{product.brand}</div>
          <h1 className="pdp-title">{product.name}</h1>
          <div className="pdp-price">
            {formatPrice(product.price)}
            {onSale && <s>{formatPrice(product.compareAt!)}</s>}
          </div>
          <div className="pdp-tax-note">
            Tax included. Shipping calculated at checkout.
          </div>

          <p className="pdp-desc">{product.desc}</p>

          <div className="stock-note">
            <span
              className={`stock-dot${
                soldOut ? " out" : lowStock ? " low" : ""
              }`}
            />
            {soldOut
              ? "Sold out"
              : lowStock
              ? `Only ${product.stock} left`
              : "In stock"}
          </div>

          <div className="field-label">
            <span>Colour</span>
            <span style={{ opacity: 0.7 }}>{colour}</span>
          </div>
          <div className="size-grid">
            {product.colours.map((c) => (
              <button
                key={c.name}
                className={`swatch-btn${colour === c.name ? " active" : ""}`}
                onClick={() => {
                  setColour(c.name);
                  setShot(0);
                }}
                aria-pressed={colour === c.name}
                title={c.name}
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

          <div className="field-label">
            <span>Size</span>
            <Link to="/sizing" style={{ textDecoration: "underline" }}>
              Size guide
            </Link>
          </div>
          <div className="size-grid">
            {product.sizes.map((s) => (
              <button
                key={s}
                className={`size-btn${size === s ? " active" : ""}`}
                onClick={() => {
                  setSize(s);
                  setSizeError(false);
                }}
                style={
                  sizeError ? { borderColor: "#b3261e" } : undefined
                }
              >
                {s}
              </button>
            ))}
          </div>

          <div className="field-label">
            <span>Quantity</span>
          </div>
          <div className="qty-container">
            <button
              className="qty-btn"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
            >
              −
            </button>
            <div className="qty-val">{qty}</div>
            <button
              className="qty-btn"
              onClick={() => setQty((q) => Math.min(q + 1, 10))}
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>

          <div className="cta-stack">
            <button
              className="btn-ghost"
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
              className="btn-primary"
              disabled={soldOut}
              onClick={() => {
                if (!requireSize()) return;
                setBuyNow({
                  id: `${product.id}::${size}::${colour}`,
                  productId: product.id,
                  name: product.name,
                  price: product.price,
                  img: product.img,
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
              className="btn-ghost"
              onClick={() => {
                toggleWishlist(product.id);
                toast(wished ? "Removed from wishlist" : "Saved to wishlist");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  display: "block",
                  stroke: "currentColor",
                }}
              >
                <HeartIcon />
              </span>
              {wished ? "Saved" : "Save for later"}
            </button>
          </div>

          <Accordion>
            <AccordionItem title="Highlights" defaultOpen>
              <ul>
                {product.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </AccordionItem>
            <AccordionItem title="Details">{product.details}</AccordionItem>
            <AccordionItem title="Shipping &amp; Returns">
              Free shipping on orders over GH₵1,500 within Ghana. International
              delivery in 5–10 business days. Unworn pieces can be returned
              within 14 days of delivery.
            </AccordionItem>
            <AccordionItem title="Care">
              Cold wash inside out, hang dry, do not tumble. For hardware and
              leather, wipe with a dry cloth and store away from direct sun.
            </AccordionItem>
          </Accordion>

          <div className="share-row">
            <button
              className="share-btn"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                toast("Link copied");
              }}
            >
              Share
            </button>
            <a
              className="share-btn"
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                product.name
              )}&url=${encodeURIComponent(window.location.href)}`}
              target="_blank"
              rel="noreferrer"
            >
              Tweet
            </a>
            <a
              className="share-btn"
              href={`https://pinterest.com/pin/create/button/?url=${encodeURIComponent(
                window.location.href
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              Pin it
            </a>
          </div>
        </motion.div>
      </div>

      <h2 className="section-heading">You may also like</h2>
      <div className="product-grid">
        {related.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} />
        ))}
      </div>
    </div>
  );
}
