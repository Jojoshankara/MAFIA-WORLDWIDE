import { useEffect } from "react";
import { Link } from "react-router-dom";

export default function NotFound() {
  useEffect(() => {
    document.title = "Not Found — MAFIA WORLDWIDE";
  }, []);

  return (
    <div className="page-inner">
      <div className="empty-state">
        <div className="empty-title">404 — Off the runway</div>
        <div className="empty-sub">
          That page doesn't exist. Head back to the shop.
        </div>
        <Link
          to="/"
          className="btn-primary"
          style={{ width: 220, lineHeight: "48px", textAlign: "center" }}
        >
          Back home
        </Link>
      </div>
    </div>
  );
}
