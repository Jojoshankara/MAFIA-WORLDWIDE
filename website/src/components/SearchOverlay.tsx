import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { searchIn } from "../data/products";
import { formatPrice, useStore } from "../store/useStore";
import { SearchIcon } from "./Icons";

const SUGGESTIONS = ["watch", "hoodie", "hat", "archive", "gold"];

export default function SearchOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const catalog = useStore((s) => s.catalog);

  const results = useMemo(
    () => (query.trim() ? searchIn(catalog, query) : catalog.slice(0, 4)),
    [query, catalog]
  );

  const go = (slug: string) => {
    onClose();
    navigate(`/product/${slug}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="search-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-label="Search products"
        >
          <div className="search-bar">
            <span style={{ width: 22, height: 22, display: "block" }}>
              <SearchIcon />
            </span>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search products"
            />
            <button
              className="mobile-menu-close"
              style={{ margin: 0 }}
              onClick={onClose}
              aria-label="Close search"
            >
              &times;
            </button>
          </div>

          <div className="search-results">
            <div className="search-hint">
              {query.trim()
                ? `${results.length} result${results.length === 1 ? "" : "s"}`
                : "Featured"}
            </div>

            {!query.trim() && (
              <div className="toolbar">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    className="chip"
                    onClick={() => setQuery(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {results.length === 0 && (
              <div className="empty-state">
                <div className="empty-title">Nothing found</div>
                <div className="empty-sub">
                  No products match “{query}”. Try a broader term.
                </div>
              </div>
            )}

            {results.map((p) => (
              <button
                key={p.id}
                className="search-row"
                style={{
                  width: "100%",
                  background: "none",
                  border: "none",
                  borderBottom: "1px solid var(--hairline-soft)",
                  color: "inherit",
                  cursor: "pointer",
                  textAlign: "left",
                }}
                onClick={() => go(p.slug)}
              >
                <div className="search-row-thumb">
                  {p.img ? (
                    <img src={p.img} alt="" />
                  ) : (
                    <span style={{ fontWeight: 900, opacity: 0.35 }}>
                      {p.name.charAt(0)}
                    </span>
                  )}
                </div>
                <div>
                  <div className="search-row-name">{p.name}</div>
                  <div className="search-row-cat">{p.category}</div>
                </div>
                <div className="search-row-price">{formatPrice(p.price)}</div>
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
