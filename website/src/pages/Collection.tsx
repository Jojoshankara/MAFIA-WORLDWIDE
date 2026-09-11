import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CATEGORIES, filterByCategory, visibleCategories } from "../data/products";
import ProductCard from "../components/ProductCard";
import Carousel from "../components/Carousel";
import { useStore } from "../store/useStore";

type SortKey = "featured" | "price-asc" | "price-desc" | "name";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "featured", label: "Featured" },
  { key: "price-asc", label: "Price: Low to High" },
  { key: "price-desc", label: "Price: High to Low" },
  { key: "name", label: "A–Z" },
];

export default function Collection() {
  const { category = "all" } = useParams();
  const [sort, setSort] = useState<SortKey>("featured");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [onlyInStock, setOnlyInStock] = useState(false);

  const label =
    category === "all"
      ? "All Products"
      : CATEGORIES.find((c) => c.slug === category)?.label ?? category;

  useEffect(() => {
    document.title = `${label} — MAFIA WORLDWIDE`;
    window.scrollTo(0, 0);
  }, [label]);

  const catalog = useStore((s) => s.catalog);
  const navCategories = visibleCategories(catalog);
  const settings = useStore((s) => s.settings);
  const session = useStore((s) => s.session);
  const [params] = useSearchParams();

  /* Owner-only preview of unapplied carousel settings. Gated on the session
     so a shared link can never show a customer work in progress. */
  const previewingCarousel =
    params.get("preview") === "carousel" && session?.role === "owner";
  const carouselDraft = settings.carouselDraft;

  const products = useMemo(() => {
    let list = filterByCategory(catalog, category);
    if (maxPrice !== null) list = list.filter((p) => p.price <= maxPrice);
    if (onlyInStock) list = list.filter((p) => p.stock > 0);
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [catalog, category, sort, maxPrice, onlyInStock]);

  return (
    <div className="page-inner">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>{label}</span>
      </div>

      {/* Owner-managed slides — same source as the runway. Size, movement
          and arrows all come from Admin -> Carousel -> Settings.
          "?preview=carousel" renders the owner's unapplied draft instead. */}
      {previewingCarousel && (
        <div className="preview-bar" role="status">
          Previewing unapplied carousel changes — visitors still see the live
          version.
        </div>
      )}
      <Carousel settings={previewingCarousel ? carouselDraft ?? undefined : undefined} />

      <div className="page-head">
        <div>
          <h1 className="page-title">{label}</h1>
          <div className="page-subtitle">{settings.collectionSubtitle}</div>
        </div>
        <div className="toolbar" style={{ margin: 0 }}>
          <select
            className="select-field"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Sort products"
          >
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="toolbar">
        <Link
          to="/shop/all"
          className={`chip${category === "all" ? " active" : ""}`}
        >
          All
        </Link>
        {navCategories.map((c) => (
          <Link
            key={c.slug}
            to={`/shop/${c.slug}`}
            className={`chip${category === c.slug ? " active" : ""}`}
          >
            {c.label}
          </Link>
        ))}
        <button
          className={`chip${maxPrice === 500 ? " active" : ""}`}
          onClick={() => setMaxPrice(maxPrice === 500 ? null : 500)}
        >
          Under GH₵500
        </button>
        <button
          className={`chip${onlyInStock ? " active" : ""}`}
          onClick={() => setOnlyInStock((v) => !v)}
        >
          In stock
        </button>
        <span className="toolbar-count">
          {products.length} item{products.length === 1 ? "" : "s"}
        </span>
      </div>

      {products.length === 0 ? (
        <div className="empty-state">
          <div className="empty-title">Nothing here yet</div>
          <div className="empty-sub">
            No products match these filters. Clear them or browse another
            collection.
          </div>
          <Link to="/shop/all" className="btn-primary" style={{ width: 220, lineHeight: "48px", textAlign: "center" }}>
            Browse all
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
