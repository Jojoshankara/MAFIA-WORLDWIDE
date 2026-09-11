import { useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatPrice, useStore } from "../store/useStore";
import { useToast } from "../components/Toast";
import ProductCard from "../components/ProductCard";
import { orderStatusLabel } from "../lib/orderStatus";

export default function Account() {
  const session = useStore((s) => s.session);
  const orders = useStore((s) => s.orders);
  const catalog = useStore((s) => s.catalog);
  const recentlyViewed = useStore((s) => s.recentlyViewed);
  const wishlist = useStore((s) => s.wishlist);
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const signOut = useStore((s) => s.signOut);

  const navigate = useNavigate();
  const toast = useToast();

  const loadMyOrders = useStore((s) => s.loadMyOrders);

  useEffect(() => {
    document.title = "Account — MAFIA WORLDWIDE";
    window.scrollTo(0, 0);
  }, []);

  /* Orders come from the database, filtered by row level security to this
     account. A guest is returned none, which is the fix for the leak. */
  useEffect(() => {
    void loadMyOrders();
  }, [loadMyOrders, session?.email]);

  const viewed = useMemo(
    () =>
      recentlyViewed
        .map((id) => catalog.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [recentlyViewed, catalog]
  );

  /* No client-side filtering. The database returns the orders whose
     `user_id` is this account and nothing else — the previous version
     matched on the email typed at checkout, which is not verified, so
     anyone who knew an address could claim that order history. An order
     placed while signed out carries no account and is not returned here. */
  const myOrders = orders;

  /* ---------- signed out ---------- */
  if (!session) {
    return (
      <div className="page-inner" style={{ maxWidth: 640 }}>
        <div className="page-head">
          <div>
            <h1 className="page-title">Account</h1>
            <div className="page-subtitle">
              Sign in to track orders and keep your wishlist across visits.
            </div>
          </div>
        </div>

        <div className="auth-card">
          <p style={{ fontSize: 13, lineHeight: 1.7, margin: "0 0 22px" }}>
            You're browsing as a guest. Your cart and wishlist are saved on this
            device — sign in to attach them to an account.
          </p>
          <Link
            to="/signin"
            className="btn-primary"
            style={{ display: "block", lineHeight: "48px", textAlign: "center" }}
          >
            Sign in or create account
          </Link>
          <div className="auth-foot">
            Store owner?{" "}
            <Link to="/admin/login" style={{ textDecoration: "underline" }}>
              Owner access
            </Link>
          </div>
        </div>

        {viewed.length > 0 && (
          <>
            <h2 className="section-heading">Recently Viewed</h2>
            <div className="product-grid">
              {viewed.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  /* ---------- owner shortcut ---------- */
  if (session.role === "owner") {
    return (
      <div className="page-inner" style={{ maxWidth: 640 }}>
        <div className="page-head">
          <div>
            <h1 className="page-title">Owner Session</h1>
            <div className="page-subtitle">Signed in as {session.email}</div>
          </div>
        </div>
        <div className="auth-card">
          <p style={{ fontSize: 13, lineHeight: 1.7, margin: "0 0 22px" }}>
            You're signed in with owner access. Manage stock, add or remove
            pieces, and review orders from the owner panel.
          </p>
          <Link
            to="/admin"
            className="btn-primary"
            style={{ display: "block", lineHeight: "48px", textAlign: "center" }}
          >
            Open owner panel
          </Link>
          <div className="auth-foot">
            <button
              type="button"
              onClick={() => {
                signOut();
                toast("Signed out");
                navigate("/");
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- signed-in customer ---------- */
  return (
    <div className="page-inner">
      <div className="page-head">
        <div>
          <h1 className="page-title">Account</h1>
          <div className="page-subtitle">
            {session.name} · {session.email}
          </div>
        </div>
        <button
          className="chip"
          onClick={() => {
            signOut();
            toast("Signed out");
            navigate("/");
          }}
        >
          Sign out
        </button>
      </div>

      <div className="cart-layout">
        <div>
          <h2 className="summary-title">Orders</h2>
          {myOrders.length === 0 ? (
            <div className="empty-state" style={{ padding: "40px 0" }}>
              <div className="empty-sub">
                No orders on this account yet.
                <br />
                Orders placed without signing in are not listed here — quote
                the order number if you need help with one.
              </div>
              <Link
                to="/shop/new"
                className="btn-primary"
                style={{
                  width: 220,
                  lineHeight: "48px",
                  textAlign: "center",
                }}
              >
                Shop new arrivals
              </Link>
            </div>
          ) : (
            myOrders.map((order) => (
              <div
                className="receipt"
                style={{ marginBottom: 20 }}
                key={order.orderNumber}
              >
                <div className="receipt-row">
                  <span style={{ fontWeight: 800 }}>
                    Order #{order.orderNumber}
                  </span>
                  <span>
                    {new Date(order.timestamp).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div className="receipt-row">
                  <span>Status</span>
                  <span>{orderStatusLabel(order.status)}</span>
                </div>
                <div className="receipt-divider" />
                {order.items.map((line) => (
                  <div className="receipt-row" key={line.id}>
                    <span>
                      {line.name} · {line.size} × {line.quantity}
                    </span>
                    <span>{formatPrice(line.price * line.quantity)}</span>
                  </div>
                ))}
                <div className="receipt-divider" />
                <div className="receipt-row" style={{ fontWeight: 800 }}>
                  <span>Total</span>
                  <span>{formatPrice(order.total)}</span>
                </div>
              </div>
            ))
          )}

          {viewed.length > 0 && (
            <>
              <h2 className="summary-title" style={{ marginTop: 40 }}>
                Recently Viewed
              </h2>
              <div className="product-grid">
                {viewed.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            </>
          )}
        </div>

        <aside className="summary-box">
          <h2 className="summary-title">Preferences</h2>
          <div className="summary-row">
            <span>Theme</span>
            <button className="link-btn" onClick={toggleTheme}>
              {theme === "dark" ? "Dark" : "Light"} — switch
            </button>
          </div>
          <div className="summary-row">
            <span>Currency</span>
            <span>GHS ₵</span>
          </div>
          <div className="summary-row">
            <span>Saved items</span>
            <Link to="/wishlist" className="link-btn">
              {wishlist.length}
            </Link>
          </div>
          <div className="summary-row">
            <span>Orders</span>
            <span>{myOrders.length}</span>
          </div>
          <div
            className="summary-row muted"
            style={{ marginTop: 20, lineHeight: 1.6 }}
          >
            <span>
              Your account and orders live on the shop's server, so they
              follow you to any device you sign in on. Your cart, wishlist and
              theme stay on this device.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
