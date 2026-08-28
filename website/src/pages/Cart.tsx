import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  FREE_SHIPPING_THRESHOLD,
  cartSubtotal,
  computeTotals,
  formatPrice,
  useStore,
} from "../store/useStore";
import { useToast } from "../components/Toast";

export default function Cart() {
  const cart = useStore((s) => s.cart);
  const setQuantity = useStore((s) => s.setQuantity);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const promo = useStore((s) => s.promo);
  const promoError = useStore((s) => s.promoError);
  const applyPromo = useStore((s) => s.applyPromo);
  const clearPromo = useStore((s) => s.clearPromo);
  const navigate = useNavigate();
  const toast = useToast();
  const [code, setCode] = useState("");

  useEffect(() => {
    document.title = "Your Cart — MAFIA WORLDWIDE";
    window.scrollTo(0, 0);
  }, []);

  const totals = computeTotals(cart, promo);
  const subtotal = cartSubtotal(cart);
  const remaining = Math.max(FREE_SHIPPING_THRESHOLD - subtotal, 0);
  const pct = Math.min((subtotal / FREE_SHIPPING_THRESHOLD) * 100, 100);

  if (cart.length === 0) {
    return (
      <div className="page-inner">
        <div className="page-head">
          <h1 className="page-title">Your Cart</h1>
        </div>
        <div className="empty-state">
          <div className="empty-title">Your cart is empty</div>
          <div className="empty-sub">
            Nothing added yet. Start with the new arrivals.
          </div>
          <Link
            to="/shop/new"
            className="btn-primary"
            style={{ width: 220, lineHeight: "48px", textAlign: "center" }}
          >
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-inner">
      <div className="page-head">
        <h1 className="page-title">Your Cart</h1>
        <Link to="/shop/all" className="link-btn">
          Continue shopping
        </Link>
      </div>

      <div className="cart-layout">
        <div>
          <AnimatePresence initial={false}>
            {cart.map((line, i) => (
              <motion.div
                key={line.id}
                className="cart-item"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(i * 0.05, 0.3),
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {line.img ? (
                  <img
                    src={line.img}
                    alt={line.name}
                    className="cart-item-image"
                  />
                ) : (
                  <div className="cart-item-placeholder">
                    {line.name.charAt(0)}
                  </div>
                )}
                <div className="cart-item-details">
                  <Link
                    to={`/product/${line.slug}`}
                    className="cart-item-title"
                  >
                    {line.name}
                  </Link>
                  <div className="cart-item-size">
                    {line.colour} · size {line.size}
                  </div>
                  <div className="cart-item-price">
                    {formatPrice(line.price * line.quantity)}
                  </div>
                  <div className="cart-item-controls">
                    <div className="cart-qty-container">
                      <button
                        className="cart-qty-btn"
                        onClick={() =>
                          setQuantity(line.id, line.quantity - 1)
                        }
                        aria-label={`Decrease quantity of ${line.name}`}
                      >
                        −
                      </button>
                      <div className="cart-qty-val">{line.quantity}</div>
                      <button
                        className="cart-qty-btn"
                        onClick={() =>
                          setQuantity(line.id, line.quantity + 1)
                        }
                        aria-label={`Increase quantity of ${line.name}`}
                      >
                        +
                      </button>
                    </div>
                    <button
                      className="link-btn"
                      onClick={() => {
                        removeFromCart(line.id);
                        toast("Removed from cart");
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <aside className="summary-box">
          <h2 className="summary-title">Order Summary</h2>

          <div className="ship-progress">
            {remaining > 0
              ? `${formatPrice(remaining)} away from free shipping`
              : "Free shipping unlocked"}
            <div className="ship-bar">
              <span style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="summary-row">
            <span>Subtotal</span>
            <span>{formatPrice(totals.subtotal)}</span>
          </div>
          {totals.discount > 0 && (
            <div className="summary-row">
              <span>Discount ({promo})</span>
              <span>−{formatPrice(totals.discount)}</span>
            </div>
          )}
          <div className="summary-row muted">
            <span>Shipping</span>
            <span>
              {totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}
            </span>
          </div>
          <div className="summary-row muted">
            <span>Tax (18%)</span>
            <span>{formatPrice(totals.tax)}</span>
          </div>

          <div className="promo-row">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Promo code"
              aria-label="Promo code"
              onKeyDown={(e) => {
                if (e.key === "Enter") applyPromo(code);
              }}
            />
            {promo ? (
              <button
                onClick={() => {
                  clearPromo();
                  setCode("");
                  toast("Promo removed");
                }}
              >
                Remove
              </button>
            ) : (
              <button
                onClick={() => {
                  applyPromo(code);
                  if (code.trim()) toast("Checking code");
                }}
              >
                Apply
              </button>
            )}
          </div>
          {promoError && <div className="field-error">{promoError}</div>}
          {promo && (
            <div
              className="field-error"
              style={{ color: "inherit", opacity: 0.7 }}
            >
              {promo} applied
            </div>
          )}

          <div className="summary-row total">
            <span>Total</span>
            <span>{formatPrice(totals.total)}</span>
          </div>

          <button
            className="btn-primary"
            onClick={() => navigate("/checkout")}
          >
            Proceed to checkout
          </button>
        </aside>
      </div>
    </div>
  );
}
