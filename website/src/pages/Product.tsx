import { Link, useParams } from "react-router-dom";
import { findBySlug } from "../data/products";
import { useStore } from "../store/useStore";
import ProductPage from "../components/ProductPage";

/* ============================================================
   THE PRODUCT ROUTE
   Finds the garment and hands it to the page.

   Nothing about how the page looks lives here. That is in
   ProductPage, which the owner panel renders too — so a change
   to the page reaches the preview without anyone remembering to
   make it twice.
   ============================================================ */

export default function Product() {
  const { slug = "" } = useParams();
  const catalog = useStore((s) => s.catalog);
  const remoteStatus = useStore((s) => s.remoteStatus);
  const product = findBySlug(catalog, slug);

  if (!product) {
    /* While the shop is still arriving, an unknown slug is more likely
       to be a product that has not loaded than one that does not exist. */
    if (remoteStatus === "loading" || remoteStatus === "idle") {
      return (
        <div className="page-inner">
          <div className="empty-state" aria-busy="true">
            <div className="empty-sub">Loading…</div>
          </div>
        </div>
      );
    }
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

  return <ProductPage product={product} />;
}
