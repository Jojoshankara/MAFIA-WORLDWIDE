import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useStore } from "../store/useStore";
import { CartIcon, SearchIcon, UserIcon } from "./Icons";

/* ============================================================
   HEADER
   Transparent, so the product imagery runs underneath it rather
   than stopping at a bar. The wordmark is pinned to the centre
   and stays put while the page moves behind it — which only
   works if nothing here paints a background.

   The floating bottom navigation is still the primary way around
   on a phone; this is the desktop counterpart, and the two share
   the same store rather than counting the cart twice.
   ============================================================ */

export default function Header({
  floating,
  onOpenSearch,
}: {
  floating: boolean;
  /** Opens the existing search overlay — the same one the bottom
      navigation uses, rather than a second search of our own. */
  onOpenSearch: () => void;
}) {
  const theme = useStore((s) => s.theme);
  const settings = useStore((s) => s.settings);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const cart = useStore((s) => s.cart);
  const [scale, setScale] = useState(1);

  const count = cart.reduce((n, l) => n + l.quantity, 0);

  useEffect(() => {
    if (!floating) return;
    const update = () =>
      setScale(Math.max(window.innerWidth / 1440, window.innerHeight / 900));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [floating]);

  /* The runway keeps its own scaled treatment; everywhere else gets
     the transparent store header. */
  if (floating) {
    return (
      <header className="header-bar" style={{ transform: `scale(${scale})` }}>
        <Link to="/" aria-label={`${settings.brandName} — home`}>
          <img
            src={settings.logo ?? "/mafia-mark.png"}
            alt={settings.brandName}
            className="brand-logo"
          />
        </Link>
        <div className="header-actions">
          <button
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label="Toggle colour theme"
          >
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="site-header">
      {/* Nothing on the left. Home, Catalog and Contact were a second
          copy of the bottom navigation, which already reaches all
          three — and a bar carrying the identity does not need to
          carry the map as well. The empty cell keeps the wordmark
          optically centred in the grid. */}
      <span aria-hidden="true" />

      {/* Pinned, and the only thing in the centre — the imagery
          passes beneath it as the page scrolls. */}
      <Link to="/" className="site-wordmark" aria-label="MAFIA — home">
        MAFIA
      </Link>

      <div className="site-header-right">
        <button
          className="header-icon"
          onClick={onOpenSearch}
          aria-label="Search"
        >
          <SearchIcon />
        </button>
        <Link to="/account" className="header-icon" aria-label="Account">
          <UserIcon />
        </Link>
        <Link
          to="/cart"
          className="header-icon"
          aria-label={`Shopping bag, ${count} ${count === 1 ? "item" : "items"}`}
        >
          <CartIcon />
          {count > 0 && (
            <span className="header-bag-count" aria-hidden="true">
              {count}
            </span>
          )}
        </Link>
        <button
          className="theme-toggle-btn header-theme"
          onClick={toggleTheme}
          aria-label="Toggle colour theme"
        >
          {theme === "dark" ? "Light" : "Dark"}
        </button>
      </div>
    </header>
  );
}
