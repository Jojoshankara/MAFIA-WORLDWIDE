import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { formatPrice, useStore } from "../store/useStore";

export default function Confirmation() {
  const order = useStore((s) => s.lastOrder);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Order Confirmed — MAFIA WORLDWIDE";
    window.scrollTo(0, 0);
    if (!order) navigate("/", { replace: true });
  }, [order, navigate]);

  if (!order) return null;

  const s = order.customer.shipping;

  return (
    <div className="page-inner">
      <motion.div
        className="confirmation-wrap"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <motion.div
          className="confirmation-icon"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          ✓
        </motion.div>
        <h1 className="confirmation-title">Order Confirmed</h1>
        <p className="confirmation-message">
          Thank you. Your order is recorded under the number below. Payment
          has not been taken yet — we will contact you on{" "}
          {order.customer.email} to arrange it and confirm dispatch.
        </p>
        <div className="confirmation-order-number">
          Order #{order.orderNumber}
        </div>

        <div className="receipt">
          <h4>Payment</h4>
          <div className="receipt-row">
            <span>Status</span>
            <span>Awaiting payment</span>
          </div>
          <div className="receipt-row">
            <span>Method</span>
            <span>{order.paymentMethod}</span>
          </div>
          <div className="receipt-row">
            <span>Reference</span>
            <span>{order.paymentRef}</span>
          </div>

          <div className="receipt-divider" />

          <h4>Ship to</h4>
          <div className="receipt-row">
            <span>
              {order.customer.firstName} {order.customer.lastName}
            </span>
            <span>{order.customer.phone}</span>
          </div>
          <div style={{ opacity: 0.75, lineHeight: 1.6 }}>
            {s.address}
            <br />
            {[s.city, s.state, s.postal].filter(Boolean).join(", ")}
            <br />
            {s.country}
          </div>

          <div className="receipt-divider" />

          <h4>Items</h4>
          {order.items.map((line) => (
            <div className="receipt-row" key={line.id}>
              <span>
                {line.name} · size {line.size} × {line.quantity}
              </span>
              <span>{formatPrice(line.price * line.quantity)}</span>
            </div>
          ))}

          <div className="receipt-divider" />

          <div className="receipt-row">
            <span>Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          {order.discount > 0 && (
            <div className="receipt-row">
              <span>Discount</span>
              <span>−{formatPrice(order.discount)}</span>
            </div>
          )}
          <div className="receipt-row">
            <span>Shipping</span>
            <span>
              {order.shipping === 0 ? "Free" : formatPrice(order.shipping)}
            </span>
          </div>
          <div className="receipt-row">
            <span>Tax</span>
            <span>{formatPrice(order.tax)}</span>
          </div>
          <div className="receipt-row" style={{ fontWeight: 800, fontSize: 14 }}>
            <span>Total</span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </div>

        <Link
          to="/shop/all"
          className="btn-primary"
          style={{ display: "block", lineHeight: "48px", textAlign: "center" }}
        >
          Continue shopping
        </Link>
      </motion.div>
    </div>
  );
}
