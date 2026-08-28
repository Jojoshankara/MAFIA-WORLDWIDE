import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store/useStore";
import ProductCard from "../components/ProductCard";

export default function Wishlist() {
  const wishlist = useStore((s) => s.wishlist);
  const catalog = useStore((s) => s.catalog);
  const products = catalog.filter((p) => wishlist.includes(p.id));

  useEffect(() => {
    document.title = "Wishlist — MAFIA WORLDWIDE";
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="page-inner">
      <div className="page-head">
        <div>
          <h1 className="page-title">Wishlist</h1>
          <div className="page-subtitle">
            {products.length} saved piece{products.length === 1 ? "" : "s"}
          </div>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="empty-state">
          <div className="empty-title">Nothing saved yet</div>
          <div className="empty-sub">
            Tap the heart on any piece to keep it here.
          </div>
          <Link
            to="/shop/all"
            className="btn-primary"
            style={{ width: 220, lineHeight: "48px", textAlign: "center" }}
          >
            Browse the shop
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
