import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { visibleCategories } from "../data/products";
import { cartCount, useStore } from "../store/useStore";
import {
  CartIcon,
  HeartIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
} from "./Icons";

export default function BottomNav({
  onOpenSearch,
}: {
  onOpenSearch: () => void;
}) {
  const cart = useStore((s) => s.cart);
  const wishlist = useStore((s) => s.wishlist);
  const catalog = useStore((s) => s.catalog);
  /* Only categories that actually hold something, so the nav never offers a
     link to an empty page. */
  const navCategories = visibleCategories(catalog);
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const count = cartCount(cart);

  return (
    <>
      <nav className="nav" aria-label="Primary">
        <button
          className="pill icon"
          onClick={onOpenSearch}
          aria-label="Search"
        >
          <SearchIcon />
        </button>

        <button
          className="pill icon nav-menu-btn"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
        >
          <MenuIcon />
        </button>

        <div className="pill links">
          {navCategories.map((c) => (
            <NavLink
              key={c.slug}
              to={`/shop/${c.slug}`}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {c.label}
            </NavLink>
          ))}
          <NavLink
            to="/journal"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Journal
          </NavLink>
        </div>

        <Link
          to="/wishlist"
          className={`pill icon${wishlist.length ? " filled" : ""}`}
          aria-label={`Wishlist (${wishlist.length})`}
        >
          <HeartIcon />
          {wishlist.length > 0 && (
            <span className="pill-badge">{wishlist.length}</span>
          )}
        </Link>

        <Link to="/account" className="pill icon" aria-label="Account">
          <UserIcon />
        </Link>

        <Link
          to="/cart"
          className="pill icon"
          aria-label={`Cart (${count} items)`}
        >
          <CartIcon />
          {count > 0 && <span className="pill-badge">{count}</span>}
        </Link>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="mobile-menu"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <button
              className="mobile-menu-close"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
            >
              &times;
            </button>
            {navCategories.map((c) => (
              <a
                key={c.slug}
                href={`/shop/${c.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  setMenuOpen(false);
                  navigate(`/shop/${c.slug}`);
                }}
              >
                {c.label}
              </a>
            ))}
            <a
              href="/journal"
              onClick={(e) => {
                e.preventDefault();
                setMenuOpen(false);
                navigate("/journal");
              }}
            >
              Journal
            </a>
            <a
              href="/wishlist"
              onClick={(e) => {
                e.preventDefault();
                setMenuOpen(false);
                navigate("/wishlist");
              }}
            >
              Wishlist
            </a>
            <a
              href="/account"
              onClick={(e) => {
                e.preventDefault();
                setMenuOpen(false);
                navigate("/account");
              }}
            >
              Account
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
