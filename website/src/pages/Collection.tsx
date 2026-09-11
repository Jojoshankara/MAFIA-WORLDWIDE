import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CATEGORIES, filterByCategory, visibleCategories } from "../data/products";
import ProductCard from "../components/ProductCard";
import { useStore } from "../store/useStore";

/* ============================================================
   THE SHOWCASE
   A room with the clothes in it, and as little else as possible.

   What used to sit above the grid — breadcrumbs, a sort menu, a
   price filter, an in-stock toggle, a full-width carousel — has
   gone. None of it was helping anyone choose a garment, and all
   of it stood between the visitor and the thing they came for.
   The carousel still runs on the home page, where a hero belongs.
   ============================================================ */

/**
 * Shown before the grid asks anyone to scroll for more.
 *
 * Enough that a full catalogue reads as a collection rather than a teaser,
 * and few enough that the page does not become a mile of scrolling. The
 * button only appears when there is genuinely more behind it.
 */
const PAGE_SIZE = 12;

export default function Collection() {
  const { category = "all" } = useParams();
  const catalog = useStore((s) => s.catalog);

  /* Straight from the owner's catalogue — add, edit or remove a piece in the
     admin panel and it lands here with no further wiring. */
  const navCategories = visibleCategories(catalog);

  const label =
    category === "all"
      ? "All"
      : CATEGORIES.find((c) => c.slug === category)?.label ?? category;

  const products = useMemo(
    () => filterByCategory(catalog, category),
    [catalog, category]
  );

  const [shown, setShown] = useState(PAGE_SIZE);

  useEffect(() => {
    document.title = `${label} — MAFIA WORLDWIDE`;
    window.scrollTo(0, 0);
  }, [label]);

  /* Changing category starts the grid again rather than carrying over a
     scroll position that no longer means anything. */
  useEffect(() => {
    setShown(PAGE_SIZE);
  }, [category]);

  const visible = products.slice(0, shown);
  const remaining = products.length - visible.length;

  return (
    <div className="showcase">
      {/* The whole of the page's chrome: where you are, and where else you
          could be. Rendered as links so each view keeps its own URL. */}
      <nav className="showcase-nav" aria-label="Collections">
        <Link
          to="/shop/all"
          className={`showcase-tab${category === "all" ? " active" : ""}`}
          aria-current={category === "all" ? "page" : undefined}
        >
          All
        </Link>
        {navCategories.map((c) => (
          <Link
            key={c.slug}
            to={`/shop/${c.slug}`}
            className={`showcase-tab${category === c.slug ? " active" : ""}`}
            aria-current={category === c.slug ? "page" : undefined}
          >
            {c.label}
          </Link>
        ))}
      </nav>

      {products.length === 0 ? (
        <div className="showcase-empty">
          <p>Nothing in this collection yet.</p>
          <Link to="/shop/all">See everything</Link>
        </div>
      ) : (
        <>
          <div className="showcase-grid">
            {visible.map((p, i) => (
              /* The existing card, in its quiet variant, and the existing
                 link — every tile opens the product page already in place. */
              <ProductCard key={p.id} product={p} index={i} variant="showcase" />
            ))}
          </div>

          {remaining > 0 && (
            <div className="showcase-more">
              <button onClick={() => setShown((n) => n + PAGE_SIZE)}>
                Show {Math.min(remaining, PAGE_SIZE)} more
              </button>
            </div>
          )}
        </>
      )}

      {/* Deliberately quiet, and only once everything is on screen. */}
      {products.length > 0 && remaining === 0 && (
        <p className="showcase-count">
          {products.length} piece{products.length === 1 ? "" : "s"}
        </p>
      )}
    </div>
  );
}
