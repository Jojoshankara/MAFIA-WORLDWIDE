import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { computeTotals, formatPrice, useStore } from "../store/useStore";
import { useToast } from "../components/Toast";
import type { Order } from "../types";

type Method = "card" | "paypal" | "mobile" | "bank";

const METHODS: { key: Method; label: string }[] = [
  { key: "card", label: "Credit Card" },
  { key: "paypal", label: "PayPal" },
  { key: "mobile", label: "Mobile Money" },
  { key: "bank", label: "Bank Transfer" },
];

const initialForm = {
  fname: "",
  lname: "",
  address: "",
  city: "",
  state: "",
  postal: "",
  country: "",
  email: "",
  phone: "",
  cardNumber: "",
  cardExpiry: "",
  cardCvc: "",
  mobileNumber: "",
  mobileProvider: "",
};

type Form = typeof initialForm;

export default function Checkout() {
  const [params] = useSearchParams();
  const buyNowMode = params.get("mode") === "buynow";

  const cart = useStore((s) => s.cart);
  const buyNowLine = useStore((s) => s.buyNowLine);
  const promo = useStore((s) => s.promo);
  const clearCart = useStore((s) => s.clearCart);
  const setBuyNow = useStore((s) => s.setBuyNow);
  const addOrder = useStore((s) => s.addOrder);
  const session = useStore((s) => s.session);
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState<Form>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, boolean>>>({});
  const [method, setMethod] = useState<Method>("card");
  const [processing, setProcessing] = useState(false);

  const lines = useMemo(
    () => (buyNowMode ? (buyNowLine ? [buyNowLine] : []) : cart),
    [buyNowMode, buyNowLine, cart]
  );

  useEffect(() => {
    document.title = "Checkout — MAFIA WORLDWIDE";
    window.scrollTo(0, 0);
  }, []);

  /* Prefill from the signed-in account so returning customers type less. */
  useEffect(() => {
    if (session?.role !== "customer") return;
    const [first, ...rest] = session.name.split(" ");
    setForm((f) => ({
      ...f,
      fname: f.fname || first || "",
      lname: f.lname || rest.join(" "),
      email: f.email || session.email,
    }));
  }, [session]);

  const totals = computeTotals(lines, buyNowMode ? null : promo);

  if (lines.length === 0) {
    return (
      <div className="page-inner">
        <div className="page-head">
          <h1 className="page-title">Checkout</h1>
        </div>
        <div className="empty-state">
          <div className="empty-title">Nothing to check out</div>
          <div className="empty-sub">Add something to your cart first.</div>
          <Link
            to="/shop/all"
            className="btn-primary"
            style={{ width: 220, lineHeight: "48px", textAlign: "center" }}
          >
            Browse the shop
          </Link>
        </div>
      </div>
    );
  }

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: false }));
  };

  const validate = (): boolean => {
    const required: (keyof Form)[] = [
      "fname",
      "lname",
      "address",
      "city",
      "state",
      "country",
      "email",
      "phone",
    ];
    if (method === "card")
      required.push("cardNumber", "cardExpiry", "cardCvc");
    if (method === "mobile") required.push("mobileNumber", "mobileProvider");
    // Ghanaian addresses commonly have no postal code — keep it optional there.
    if (form.country && form.country !== "GH") required.push("postal");

    const next: Partial<Record<keyof Form, boolean>> = {};
    required.forEach((k) => {
      if (!String(form[k]).trim()) next[k] = true;
    });
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) next.email = true;
    if (
      method === "card" &&
      form.cardNumber &&
      form.cardNumber.replace(/\s/g, "").length < 13
    )
      next.cardNumber = true;

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = () => {
    if (!validate()) {
      toast("Check the highlighted fields");
      return;
    }
    setProcessing(true);
    setTimeout(() => {
      const order: Order = {
        orderNumber: "TGB" + Math.random().toString().slice(2, 11),
        userEmail: session?.email,
        paymentRef: "PAY-DEMO-" + Math.random().toString().slice(2, 9),
        paymentMethod:
          METHODS.find((m) => m.key === method)?.label ?? "Credit Card",
        customer: {
          firstName: form.fname,
          lastName: form.lname,
          email: form.email,
          phone: form.phone,
          shipping: {
            address: form.address,
            city: form.city,
            state: form.state,
            postal: form.postal,
            country: form.country,
          },
        },
        items: lines,
        subtotal: totals.subtotal,
        shipping: totals.shipping,
        discount: totals.discount,
        tax: totals.tax,
        total: totals.total,
        timestamp: new Date().toISOString(),
      };
      void (async () => {
        try {
          await addOrder(order);
        } catch (err) {
          /* Better to say the order did not go through than to show a
             confirmation for a sale the shop has no record of. */
          setProcessing(false);
          toast(
            err instanceof Error && err.message
              ? `Order not placed: ${err.message}`
              : "Order not placed — please try again."
          );
          return;
        }
        if (buyNowMode) setBuyNow(null);
        else clearCart();
        setProcessing(false);
        navigate("/confirmation");
      })();
    }, 1400);
  };

  const cls = (k: keyof Form) => (errors[k] ? "invalid" : "");

  return (
    <div className="page-inner">
      <div className="page-head">
        <h1 className="page-title">Checkout</h1>
      </div>

      <div className="steps">
        <span className="step">Cart</span>
        <span className="step active">Details &amp; Payment</span>
        <span className="step">Confirmation</span>
      </div>

      <div className="checkout-layout">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="checkout-section-title">Shipping Address</h2>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="fname">First name</label>
              <input id="fname" className={cls("fname")} value={form.fname} onChange={set("fname")} autoComplete="given-name" />
            </div>
            <div className="form-group">
              <label htmlFor="lname">Last name</label>
              <input id="lname" className={cls("lname")} value={form.lname} onChange={set("lname")} autoComplete="family-name" />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="address">Street address</label>
            <input id="address" className={cls("address")} value={form.address} onChange={set("address")} autoComplete="street-address" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="city">City</label>
              <input id="city" className={cls("city")} value={form.city} onChange={set("city")} autoComplete="address-level2" />
            </div>
            <div className="form-group">
              <label htmlFor="state">State / Region</label>
              <input id="state" className={cls("state")} value={form.state} onChange={set("state")} autoComplete="address-level1" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="postal">
                Postal code {form.country === "GH" && "(optional)"}
              </label>
              <input id="postal" className={cls("postal")} value={form.postal} onChange={set("postal")} autoComplete="postal-code" />
            </div>
            <div className="form-group">
              <label htmlFor="country">Country</label>
              <select id="country" className={cls("country")} value={form.country} onChange={set("country")}>
                <option value="">Select country</option>
                <option value="GH">Ghana</option>
                <option value="NG">Nigeria</option>
                <option value="US">United States</option>
                <option value="UK">United Kingdom</option>
                <option value="CA">Canada</option>
                <option value="AU">Australia</option>
              </select>
            </div>
          </div>
          {form.country === "GH" && (
            <div className="notice-box" style={{ marginBottom: 20 }}>
              Ghanaian residents may leave the postal code blank — a digital
              address or landmark in the street field is enough.
            </div>
          )}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="email">Email address</label>
              <input id="email" type="email" className={cls("email")} value={form.email} onChange={set("email")} autoComplete="email" />
            </div>
            <div className="form-group">
              <label htmlFor="phone">Phone number</label>
              <input id="phone" type="tel" className={cls("phone")} value={form.phone} onChange={set("phone")} autoComplete="tel" />
            </div>
          </div>

          <h2 className="checkout-section-title">Payment Method</h2>
          <div className="payment-methods">
            {METHODS.map((m) => (
              <button
                key={m.key}
                className={`payment-method-btn${method === m.key ? " active" : ""}`}
                onClick={() => setMethod(m.key)}
                aria-pressed={method === m.key}
              >
                <span className="payment-method-radio" />
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {method === "card" && (
            <div className="payment-details">
              <div className="form-group">
                <label htmlFor="cardNumber">Card number</label>
                <input id="cardNumber" inputMode="numeric" placeholder="1234 5678 9012 3456" className={cls("cardNumber")} value={form.cardNumber} onChange={set("cardNumber")} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="cardExpiry">Expiry date</label>
                  <input id="cardExpiry" placeholder="MM/YY" className={cls("cardExpiry")} value={form.cardExpiry} onChange={set("cardExpiry")} />
                </div>
                <div className="form-group">
                  <label htmlFor="cardCvc">CVC</label>
                  <input id="cardCvc" placeholder="123" className={cls("cardCvc")} value={form.cardCvc} onChange={set("cardCvc")} />
                </div>
              </div>
              <div className="notice-box">
                Demo storefront — no card is charged and nothing is transmitted.
              </div>
            </div>
          )}

          {method === "paypal" && (
            <div className="payment-details">
              <div className="notice-box">
                You will be redirected to PayPal to complete your purchase
                securely.
              </div>
            </div>
          )}

          {method === "mobile" && (
            <div className="payment-details">
              <div className="form-group">
                <label htmlFor="mobileNumber">Mobile number</label>
                <input id="mobileNumber" type="tel" placeholder="+233 XX XXX XXXX" className={cls("mobileNumber")} value={form.mobileNumber} onChange={set("mobileNumber")} />
              </div>
              <div className="form-group">
                <label htmlFor="mobileProvider">Provider</label>
                <select id="mobileProvider" className={cls("mobileProvider")} value={form.mobileProvider} onChange={set("mobileProvider")}>
                  <option value="">Select provider</option>
                  <option value="mtn">MTN Mobile Money</option>
                  <option value="telecel">Telecel Cash</option>
                  <option value="airteltigo">AirtelTigo Money</option>
                </select>
              </div>
            </div>
          )}

          {method === "bank" && (
            <div className="payment-details">
              <p style={{ fontSize: 13, marginTop: 0 }}>
                Bank transfer details will be provided after order confirmation.
                You will receive payment instructions via email.
              </p>
              <div className="notice-box">
                Note: allow 2–3 business days for bank transfers to process.
              </div>
            </div>
          )}

          <div className="checkout-actions">
            <button
              className="btn-ghost"
              onClick={() => (buyNowMode ? navigate(-1) : navigate("/cart"))}
            >
              Back
            </button>
            <button
              className="btn-primary"
              onClick={submit}
              disabled={processing}
            >
              {processing ? "Processing order…" : "Complete purchase"}
            </button>
          </div>
        </motion.div>

        <aside className="summary-box">
          <h2 className="summary-title">Order Summary</h2>
          {lines.map((line) => (
            <div className="order-summary-item" key={line.id}>
              {line.img ? (
                <img src={line.img} alt="" className="order-summary-item-img" />
              ) : (
                <div className="order-summary-item-ph">
                  {line.name.charAt(0)}
                </div>
              )}
              <div className="order-summary-item-info">
                <div className="order-summary-item-name">{line.name}</div>
                <div className="order-summary-item-qty">
                  size {line.size} · qty {line.quantity}
                </div>
                <div>{formatPrice(line.price * line.quantity)}</div>
              </div>
            </div>
          ))}

          <div className="order-summary-totals">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(totals.subtotal)}</span>
            </div>
            {totals.discount > 0 && (
              <div className="summary-row">
                <span>Discount</span>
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
            <div className="summary-row total">
              <span>Total</span>
              <span>{formatPrice(totals.total)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
