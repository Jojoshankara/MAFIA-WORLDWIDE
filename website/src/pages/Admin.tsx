import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CATEGORIES, slugify } from "../data/products";
import { formatPrice, useStore } from "../store/useStore";
import { useToast } from "../components/Toast";
import { uploadMedia } from "../lib/mediaStorage";
import SaveIndicator from "../components/admin/SaveIndicator";
import type { Category, Colourway, Product } from "../types";
import CarouselManager from "../components/admin/CarouselManager";
import BrandingEditor from "../components/admin/BrandingEditor";
import BackupPanel from "../components/admin/BackupPanel";
import HeroEditor from "../components/admin/HeroEditor";
import ProductEditor from "../components/admin/ProductEditor";
import ProductPageEditor from "../components/admin/ProductPageEditor";

/** Named colourways the owner can pick by name when adding a piece. */
const PALETTE: Record<string, Colourway> = {
  black: { name: "Black", hex: "#111111", ink: "#f5f5f5" },
  white: { name: "White", hex: "#f7f7f5", ink: "#111111" },
  brown: { name: "Brown", hex: "#6b4a2f", ink: "#f4ece2" },
  pink: { name: "Pink", hex: "#f2a0bd", ink: "#ffffff" },
  olive: { name: "Olive", hex: "#5f6234", ink: "#d9b96a" },
  blue: { name: "Blue", hex: "#12224a", ink: "#4aa8ff" },
  red: { name: "Red", hex: "#2a0d0d", ink: "#ff5a3c" },
  grey: { name: "Grey", hex: "#b8b8b8", ink: "#111111" },
  gray: { name: "Grey", hex: "#b8b8b8", ink: "#111111" },
  gold: { name: "Gold", hex: "#111111", ink: "#c9a227" },
  cream: { name: "Cream", hex: "#efe7d8", ink: "#111111" },
};

/** Resolve a free-text colour name to a colourway, falling back to neutral. */
function resolveColour(raw: string): Colourway {
  const key = raw.trim().toLowerCase();
  if (PALETTE[key]) return PALETTE[key];
  return { name: raw.trim(), hex: "#9a9a9a", ink: "#111111" };
}

const CATEGORY_OPTIONS: Category[] = [
  "apparel",
  "headwear",
  "accessories",
  "archive",
];

const DEFAULT_SIZES: Record<Category, string> = {
  apparel: "XS, S, M, L, XL, XXL",
  headwear: "ONE SIZE",
  accessories: "ONE SIZE",
  archive: "XS, S, M, L, XL, XXL",
};

/** Rough cap so a few uploads don't blow the ~5MB localStorage budget. */
const MAX_IMAGE_BYTES = 1_200_000;

const emptyDraft = {
  name: "",
  category: "apparel" as Category,
  price: "",
  compareAt: "",
  stock: "0",
  sizes: DEFAULT_SIZES.apparel,
  colours: "Black, White",
  graphicText: "",
  desc: "",
  details: "",
  highlights: "",
  tags: "",
  img: null as string | null,
  isNew: true,
};

type Draft = typeof emptyDraft;
type Tab =
  | "inventory"
  | "add"
  | "hero"
  | "carousel"
  | "branding"
  | "orders"
  | "backup";

export default function Admin() {
  const session = useStore((s) => s.session);
  const catalog = useStore((s) => s.catalog);
  const orders = useStore((s) => s.orders);
  const loadMyOrders = useStore((s) => s.loadMyOrders);

  /* Orders live in the database now. An owner is returned every one of them
     by the same policy that returns a customer only their own. */
  useEffect(() => {
    void loadMyOrders();
  }, [loadMyOrders]);
  const slides = useStore((s) => s.slides);
  /* Marks the Hero and Carousel tabs when changes are waiting to go live. */
  const heroDraftPending = useStore((s) => s.settings.heroDraft !== null);
  const carouselDraftPending = useStore(
    (s) => s.settings.carouselDraft !== null
  );
  const addProduct = useStore((s) => s.addProduct);
  const updateProduct = useStore((s) => s.updateProduct);
  const removeProduct = useStore((s) => s.removeProduct);
  const resetCatalog = useStore((s) => s.resetCatalog);
  const signOut = useStore((s) => s.signOut);

  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<Tab>("inventory");
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  /** Which product's customer-facing page is open in the live editor. */
  const [pageId, setPageId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    document.title = "Owner Panel — MAFIA WORLDWIDE";
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (session?.role !== "owner") navigate("/admin/login", { replace: true });
  }, [session, navigate]);

  const stats = useMemo(() => {
    const units = catalog.reduce((n, p) => n + p.stock, 0);
    const value = catalog.reduce((n, p) => n + p.stock * p.price, 0);
    const low = catalog.filter((p) => p.stock > 0 && p.stock <= 15).length;
    const out = catalog.filter((p) => p.stock === 0).length;
    const revenue = orders.reduce((n, o) => n + o.total, 0);
    return { units, value, low, out, revenue };
  }, [catalog, orders]);

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((p) =>
      `${p.name} ${p.category} ${p.slug}`.toLowerCase().includes(q)
    );
  }, [catalog, filter]);

  if (session?.role !== "owner") return null;

  /* ---------- add product ---------- */

  const setField = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setDraftError(null);
  };

  const pickImage = async (file: File | undefined) => {
    if (!file || uploading) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setDraftError(
        `Image is ${(file.size / 1_000_000).toFixed(
          1
        )}MB — keep it under 1.2MB so the shop stays quick to load.`
      );
      return;
    }
    setUploading(true);
    try {
      const { url } = await uploadMedia(file, "products");
      setField("img", url);
    } catch (err) {
      setDraftError(
        err instanceof Error ? err.message : "That image could not be uploaded."
      );
    } finally {
      setUploading(false);
    }
  };

  const commitProduct = (e: React.FormEvent) => {
    e.preventDefault();

    const name = draft.name.trim();
    const price = Number(draft.price);
    const stock = Number(draft.stock);
    const compareAt = draft.compareAt ? Number(draft.compareAt) : undefined;
    const sizes = draft.sizes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const colours = draft.colours
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean)
      .map(resolveColour);

    if (!name) return setDraftError("Give the piece a name");
    if (!Number.isFinite(price) || price <= 0)
      return setDraftError("Enter a price above zero");
    if (!Number.isFinite(stock) || stock < 0)
      return setDraftError("Stock must be zero or more");
    if (compareAt !== undefined && (!Number.isFinite(compareAt) || compareAt <= price))
      return setDraftError("Compare-at price must be higher than the price");
    if (sizes.length === 0) return setDraftError("List at least one size");
    if (colours.length === 0) return setDraftError("List at least one colour");

    const product: Product = {
      id: `tog-${Date.now().toString(36)}`,
      slug: slugify(name, catalog.map((p) => p.slug)),
      name: name.toUpperCase(),
      brand: "MAFIA WORLDWIDE",
      desc: draft.desc.trim() || `${name} by Mafia Worldwide.`,
      price,
      compareAt,
      img: draft.img,
      category: draft.category,
      sizes,
      colours,
      graphicText: draft.graphicText.trim() || undefined,
      highlights: draft.highlights
        .split(/[,\n]/)
        .map((h) => h.trim())
        .filter(Boolean),
      details: draft.details.trim(),
      tags: draft.tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      stock,
      isNew: draft.isNew,
    };

    addProduct(product);
    setDraft(emptyDraft);
    if (fileRef.current) fileRef.current.value = "";
    toast(`${product.name} added`);
    setTab("inventory");
  };

  return (
    <div className="page-inner">
      <SaveIndicator />
      <div className="page-head">
        <div>
          <h1 className="page-title">Owner Panel</h1>
          <div className="page-subtitle">
            Signed in as {session.email} · inventory, stock and orders
          </div>
        </div>
        <div className="toolbar" style={{ margin: 0 }}>
          <Link to="/" className="chip">
            View store
          </Link>
          <button
            className="chip"
            onClick={() => {
              signOut();
              toast("Owner session ended");
              navigate("/");
            }}
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-tile">
          <span className="stat-label">Products</span>
          <span className="stat-value">{catalog.length}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Units in stock</span>
          <span className="stat-value">{stats.units}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Inventory value</span>
          <span className="stat-value">{formatPrice(stats.value)}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Low / sold out</span>
          <span className="stat-value">
            {stats.low} / {stats.out}
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Orders · revenue</span>
          <span className="stat-value">
            {orders.length} · {formatPrice(stats.revenue)}
          </span>
        </div>
      </div>

      <div className="toolbar">
        <button
          className={`chip${tab === "inventory" ? " active" : ""}`}
          onClick={() => setTab("inventory")}
        >
          Inventory
        </button>
        <button
          className={`chip${tab === "add" ? " active" : ""}`}
          onClick={() => setTab("add")}
        >
          Add item
        </button>
        <button
          className={`chip${tab === "hero" ? " active" : ""}`}
          onClick={() => setTab("hero")}
        >
          Hero{heroDraftPending ? " •" : ""}
        </button>
        <button
          className={`chip${tab === "carousel" ? " active" : ""}`}
          onClick={() => setTab("carousel")}
        >
          Carousel ({slides.filter((sl) => sl.visible).length})
          {carouselDraftPending ? " •" : ""}
        </button>
        <button
          className={`chip${tab === "branding" ? " active" : ""}`}
          onClick={() => setTab("branding")}
        >
          Branding
        </button>
        <button
          className={`chip${tab === "orders" ? " active" : ""}`}
          onClick={() => setTab("orders")}
        >
          Orders ({orders.length})
        </button>
        <button
          className={`chip${tab === "backup" ? " active" : ""}`}
          onClick={() => setTab("backup")}
        >
          Backup
        </button>
      </div>

      {/* ---------------- INVENTORY ---------------- */}
      {tab === "inventory" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="toolbar">
            <input
              className="admin-search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter by name or category"
              aria-label="Filter inventory"
            />
            <span className="toolbar-count">
              {visible.length} of {catalog.length}
            </span>
          </div>

          {catalog.length === 0 ? (
            <div className="empty-state">
              <div className="empty-title">No products</div>
              <div className="empty-sub">
                The storefront is empty. Add a piece, or restore the starter
                catalog.
              </div>
              <button
                className="btn-primary"
                style={{ width: 240 }}
                onClick={() => {
                  resetCatalog();
                  toast("Starter catalog restored");
                }}
              >
                Restore starter catalog
              </button>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Piece</th>
                    <th scope="col">Category</th>
                    <th scope="col">Price (GH₵)</th>
                    <th scope="col">Stock</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="admin-piece">
                          <div className="admin-thumb">
                            {(() => {
                              const shot = p.colours[0]?.images?.[0] ?? p.img;
                              return shot ? (
                                <img src={shot} alt="" />
                              ) : (
                                <span>{p.name.charAt(0)}</span>
                              );
                            })()}
                          </div>
                          <div>
                            <Link
                              to={`/product/${p.slug}`}
                              className="admin-piece-name"
                            >
                              {p.name}
                            </Link>
                            <div className="admin-piece-meta">
                              {p.sizes.join(" · ")}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>
                        <select
                          className="admin-input"
                          value={p.category}
                          onChange={(e) =>
                            updateProduct(p.id, {
                              category: e.target.value as Category,
                            })
                          }
                          aria-label={`Category for ${p.name}`}
                        >
                          {CATEGORY_OPTIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td>
                        <input
                          className="admin-input num"
                          type="number"
                          min={0}
                          step="any"
                          value={p.price}
                          onChange={(e) =>
                            updateProduct(p.id, {
                              price: Math.max(Number(e.target.value) || 0, 0),
                            })
                          }
                          aria-label={`Price for ${p.name}`}
                        />
                      </td>

                      <td>
                        <div className="admin-stock">
                          <button
                            className="cart-qty-btn"
                            onClick={() =>
                              updateProduct(p.id, {
                                stock: Math.max(p.stock - 1, 0),
                              })
                            }
                            aria-label={`Decrease stock of ${p.name}`}
                          >
                            −
                          </button>
                          <input
                            className="admin-input num"
                            type="number"
                            min={0}
                            value={p.stock}
                            onChange={(e) =>
                              updateProduct(p.id, {
                                stock: Math.max(Number(e.target.value) || 0, 0),
                              })
                            }
                            aria-label={`Stock for ${p.name}`}
                          />
                          <button
                            className="cart-qty-btn"
                            onClick={() =>
                              updateProduct(p.id, { stock: p.stock + 1 })
                            }
                            aria-label={`Increase stock of ${p.name}`}
                          >
                            +
                          </button>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`stock-pill${
                            p.stock === 0
                              ? " out"
                              : p.stock <= 15
                              ? " low"
                              : ""
                          }`}
                        >
                          {p.stock === 0
                            ? "Sold out"
                            : p.stock <= 15
                            ? "Low"
                            : "In stock"}
                        </span>
                      </td>

                      <td>
                        {confirmId === p.id ? (
                          <div className="admin-confirm">
                            <button
                              className="admin-danger"
                              onClick={() => {
                                removeProduct(p.id);
                                setConfirmId(null);
                                toast(`${p.name} removed`);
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
                          <div className="admin-confirm">
                            <button
                              className="link-btn"
                              onClick={() => setEditingId(p.id)}
                            >
                              Edit
                            </button>
                            <button
                              className="link-btn"
                              onClick={() => setPageId(p.id)}
                            >
                              Page
                            </button>
                            <button
                              className="link-btn"
                              onClick={() => setConfirmId(p.id)}
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {catalog.length > 0 && (
            <div className="admin-note">
              Price, stock and category save as you type. Removing a piece also
              clears it from the shop for everybody.
              <button
                className="link-btn"
                style={{ marginLeft: 12 }}
                onClick={() => {
                  resetCatalog();
                  toast("Starter catalog restored");
                }}
              >
                Restore starter catalog
              </button>
            </div>
          )}
        </motion.div>
      )}

      {/* ---------------- ADD ITEM ---------------- */}
      {tab === "add" && (
        <motion.form
          className="admin-form"
          onSubmit={commitProduct}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="admin-form-main">
            <h2 className="checkout-section-title">New Piece</h2>

            <div className="form-group">
              <label htmlFor="p-name">Name</label>
              <input
                id="p-name"
                value={draft.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="e.g. Covenant Bomber Jacket"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="p-cat">Category</label>
                <select
                  id="p-cat"
                  value={draft.category}
                  onChange={(e) => {
                    const c = e.target.value as Category;
                    setDraft((d) => ({
                      ...d,
                      category: c,
                      sizes: DEFAULT_SIZES[c],
                    }));
                  }}
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="p-stock">Stock on hand</label>
                <input
                  id="p-stock"
                  type="number"
                  min={0}
                  value={draft.stock}
                  onChange={(e) => setField("stock", e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="p-price">Price (GH₵)</label>
                <input
                  id="p-price"
                  type="number"
                  min={0}
                  step="any"
                  value={draft.price}
                  onChange={(e) => setField("price", e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="p-compare">Compare-at price (optional)</label>
                <input
                  id="p-compare"
                  type="number"
                  min={0}
                  step="any"
                  value={draft.compareAt}
                  onChange={(e) => setField("compareAt", e.target.value)}
                  placeholder="Shows a SALE badge"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="p-sizes">Sizes (comma separated)</label>
              <input
                id="p-sizes"
                value={draft.sizes}
                onChange={(e) => setField("sizes", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="p-colours">Colourways (comma separated)</label>
              <input
                id="p-colours"
                value={draft.colours}
                onChange={(e) => setField("colours", e.target.value)}
                placeholder="Black, White, Pink"
              />
              <div className="field-help">
                Known names ({Object.keys(PALETTE).filter((k) => k !== "gray").join(", ")})
                get their real swatch colour. Anything else renders neutral grey.
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="p-graphic">Graphic text (shown on the swatch)</label>
              <input
                id="p-graphic"
                value={draft.graphicText}
                onChange={(e) => setField("graphicText", e.target.value)}
                placeholder="e.g. MEMBERS ONLY"
              />
            </div>

            <div className="form-group">
              <label htmlFor="p-desc">Short description</label>
              <textarea
                id="p-desc"
                rows={3}
                value={draft.desc}
                onChange={(e) => setField("desc", e.target.value)}
                placeholder="One line shown on the runway and product page."
              />
            </div>

            <div className="form-group">
              <label htmlFor="p-details">Details</label>
              <textarea
                id="p-details"
                rows={3}
                value={draft.details}
                onChange={(e) => setField("details", e.target.value)}
                placeholder="Fabric, construction, fit notes."
              />
            </div>

            <div className="form-group">
              <label htmlFor="p-highlights">
                Highlights (one per line or comma separated)
              </label>
              <textarea
                id="p-highlights"
                rows={3}
                value={draft.highlights}
                onChange={(e) => setField("highlights", e.target.value)}
                placeholder={"450 GSM fleece\ncustom hardware"}
              />
            </div>

            <div className="form-group">
              <label htmlFor="p-tags">Search tags (comma separated)</label>
              <input
                id="p-tags"
                value={draft.tags}
                onChange={(e) => setField("tags", e.target.value)}
                placeholder="jacket, outerwear, bomber"
              />
            </div>

            <label className="admin-check">
              <input
                type="checkbox"
                checked={draft.isNew}
                onChange={(e) => setField("isNew", e.target.checked)}
              />
              Show in New Arrivals
            </label>

            {draftError && <div className="field-error">{draftError}</div>}

            <div className="checkout-actions">
              <button
                className="btn-ghost"
                type="button"
                onClick={() => {
                  setDraft(emptyDraft);
                  if (fileRef.current) fileRef.current.value = "";
                }}
              >
                Clear
              </button>
              <button className="btn-primary" type="submit">
                Add to catalog
              </button>
            </div>
          </div>

          <aside className="admin-form-side">
            <h3 className="summary-title">Image</h3>
            <div className="admin-preview">
              {draft.img ? (
                <img src={draft.img} alt="Preview" />
              ) : (
                <span>{(draft.name || "Piece").split(" ")[0]}</span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="admin-file"
              disabled={uploading}
              onChange={(e) => void pickImage(e.target.files?.[0])}
              aria-label="Product image"
            />
            {draft.img && (
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setField("img", null);
                  if (fileRef.current) fileRef.current.value = "";
                }}
              >
                Remove image
              </button>
            )}
            <p className="admin-side-note">
              Optional. With no image the piece shows the typographic placeholder
              used across the runway. Images are saved into the page itself,
              which every visitor downloads, so keep them under 1.2MB.
            </p>
          </aside>
        </motion.form>
      )}

      {/* ---------------- CAROUSEL ---------------- */}
      {tab === "hero" && <HeroEditor />}
      {tab === "carousel" && <CarouselManager />}

      {/* ---------------- BRANDING ---------------- */}
      {tab === "branding" && <BrandingEditor />}

      {/* ---------------- BACKUP ---------------- */}
      {tab === "backup" && <BackupPanel />}

      {/* ---------------- ORDERS ---------------- */}
      {tab === "orders" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          {orders.length === 0 ? (
            <div className="empty-state">
              <div className="empty-title">No orders yet</div>
              <div className="empty-sub">
                Orders placed through checkout appear here, wherever the
                customer bought from. Stock is decremented automatically.
              </div>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Order</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Items</th>
                    <th scope="col">Payment</th>
                    <th scope="col">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.orderNumber}>
                      <td>
                        <div className="admin-piece-name">#{o.orderNumber}</div>
                        <div className="admin-piece-meta">
                          {new Date(o.timestamp).toLocaleString("en-GB", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </td>
                      <td>
                        <div>
                          {o.customer.firstName} {o.customer.lastName}
                        </div>
                        <div className="admin-piece-meta">
                          {o.customer.email}
                        </div>
                        <div className="admin-piece-meta">
                          {o.customer.shipping.city},{" "}
                          {o.customer.shipping.country}
                        </div>
                      </td>
                      <td>
                        {o.items.map((l) => (
                          <div key={l.id} className="admin-piece-meta">
                            {l.name} · {l.size} × {l.quantity}
                          </div>
                        ))}
                      </td>
                      <td>{o.paymentMethod}</td>
                      <td style={{ fontWeight: 800 }}>
                        {formatPrice(o.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}

      {pageId && (() => {
        const target = catalog.find((p) => p.id === pageId);
        if (!target) return null;
        return (
          <ProductPageEditor product={target} onClose={() => setPageId(null)} />
        );
      })()}

      {editingId && (() => {
        const target = catalog.find((p) => p.id === editingId);
        if (!target) return null;
        return (
          <ProductEditor
            product={target}
            onCancel={() => setEditingId(null)}
            onSave={(patch) => {
              updateProduct(patch.id, patch);
              setEditingId(null);
              toast(`${patch.name} saved`);
            }}
          />
        );
      })()}

      <div className="auth-note" style={{ marginTop: 40 }}>
        Everything here is saved to the shop's database, so an edit made on
        this screen is what every visitor sees, on any device. Categories shown
        to shoppers:{" "}
        {CATEGORIES.map((c) => c.label).join(", ")}.
      </div>
    </div>
  );
}
