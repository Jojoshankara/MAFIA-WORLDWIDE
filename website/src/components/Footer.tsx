import { useState } from "react";
import { Link } from "react-router-dom";
import { visibleCategories } from "../data/products";
import { BRAND, SOCIALS } from "../config/brand";
import { useToast } from "./Toast";
import { useStore } from "../store/useStore";

export default function Footer() {
  const [email, setEmail] = useState("");
  const toast = useToast();
  const settings = useStore((s) => s.settings);
  const catalog = useStore((s) => s.catalog);
  const navCategories = visibleCategories(catalog);

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-col">
          <h5>
            {BRAND.stylised} {BRAND.mark}
          </h5>
          <p className="footer-creed">{settings.tagline}</p>
          <p>{settings.footerBlurb}</p>
          <form
            className="newsletter"
            onSubmit={(e) => {
              e.preventDefault();
              if (!/^\S+@\S+\.\S+$/.test(email)) {
                toast("Enter a valid email");
                return;
              }
              setEmail("");
              toast("You're on the list");
            }}
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              aria-label="Email address for drop notifications"
            />
            <button type="submit">Join</button>
          </form>
          <p className="footer-fine">{settings.newsletterNote}</p>
        </div>

        <div className="footer-col">
          <h5>Shop</h5>
          {navCategories.map((c) => (
            <Link key={c.slug} to={`/shop/${c.slug}`}>
              {c.label}
            </Link>
          ))}
          <Link to="/shop/all">All Products</Link>
          <Link to="/journal">Journal</Link>
        </div>

        <div className="footer-col">
          <h5>Support</h5>
          <Link to="/signin">Sign In</Link>
          <Link to="/account">Order Status</Link>
          <Link to="/shipping">Shipping &amp; Returns</Link>
          <Link to="/sizing">Size Guide</Link>
          <Link to="/faq">FAQ</Link>
        </div>

        <div className="footer-col">
          <h5>Follow</h5>
          {SOCIALS.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noreferrer">
              {s.label} — {s.handle}
            </a>
          ))}
          <Link to="/about" style={{ marginTop: 14 }}>
            About
          </Link>
          <Link to="/stockists">Stockists</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/admin/login">Owner Login</Link>
        </div>
      </div>

      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} {settings.brandName} {BRAND.mark}
        </span>
        <span>{settings.tagline}</span>
        <span>Ghana (GHS ₵) · Prices include tax</span>
      </div>
    </footer>
  );
}
