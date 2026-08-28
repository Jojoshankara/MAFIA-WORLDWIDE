import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { cartCount, useStore } from "../store/useStore";

export default function CartNotificationDrawer() {
  const open = useStore((s) => s.drawerOpen);
  const lastAdded = useStore((s) => s.lastAdded);
  const close = useStore((s) => s.closeDrawer);
  const cart = useStore((s) => s.cart);
  const count = cartCount(cart);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(close, 6000);
    return () => clearTimeout(t);
  }, [open, lastAdded, close]);

  return (
    <AnimatePresence>
      {open && lastAdded && (
        <motion.aside
          className="cart-drawer"
          initial={{ y: -340 }}
          animate={{ y: 0 }}
          exit={{ y: -340 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          role="status"
        >
          <div className="drawer-header">
            <span className="drawer-header-title">Just added to your cart</span>
            <button
              className="drawer-close-btn"
              onClick={close}
              aria-label="Close notification"
            >
              &times;
            </button>
          </div>

          <div className="drawer-item-row">
            {lastAdded.img ? (
              <img
                src={lastAdded.img}
                alt={lastAdded.name}
                className="drawer-item-img"
              />
            ) : (
              <div className="drawer-item-thumb">
                {lastAdded.name.charAt(0)}
              </div>
            )}
            <div className="drawer-item-info">
              <div className="drawer-item-title">{lastAdded.name}</div>
              <div className="drawer-item-meta">
                {lastAdded.colour} · size {lastAdded.size}
              </div>
            </div>
            <div className="drawer-item-qty">Qty: {lastAdded.quantity}</div>
          </div>

          <Link to="/cart" className="drawer-action-btn" onClick={close}>
            View cart ({count})
          </Link>
          <button className="drawer-continue-link" onClick={close}>
            Continue shopping
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
