import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useStore } from "../store/useStore";
import { useToast } from "../components/Toast";
import { OWNER_EMAIL, OWNER_PASSCODE, SHOW_DEMO_HINT } from "../config/admin";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const ownerSignIn = useStore((s) => s.ownerSignIn);
  const session = useStore((s) => s.session);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    document.title = "Owner Access — MAFIA WORLDWIDE";
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (session?.role === "owner") navigate("/admin", { replace: true });
  }, [session, navigate]);

  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const problem = await ownerSignIn(email, passcode);
      if (problem) {
        setError(problem);
        return;
      }
      toast("Owner session started");
      navigate("/admin");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-inner" style={{ maxWidth: 520 }}>
      <div className="page-head">
        <div>
          <h1 className="page-title">Owner Access</h1>
          <div className="page-subtitle">
            Staff only — inventory and orders.
          </div>
        </div>
      </div>

      <motion.form
        className="auth-card"
        onSubmit={submit}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="form-group">
          <label htmlFor="owner-email">Owner email</label>
          <input
            id="owner-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            autoComplete="username"
          />
        </div>

        <div className="form-group">
          <label htmlFor="owner-passcode">Passcode</label>
          <input
            id="owner-passcode"
            type="password"
            value={passcode}
            onChange={(e) => {
              setPasscode(e.target.value);
              setError(null);
            }}
            autoComplete="current-password"
          />
        </div>

        {error && <div className="field-error">{error}</div>}

        <button className="btn-primary" type="submit" disabled={busy}>
          {busy ? "Checking…" : "Enter owner panel"}
        </button>

        <div className="auth-foot">
          Customer?{" "}
          <Link to="/signin" style={{ textDecoration: "underline" }}>
            Sign in here
          </Link>
        </div>
      </motion.form>

      {SHOW_DEMO_HINT && (
        <div className="auth-note">
          <strong>Demo access</strong> — {OWNER_EMAIL} / {OWNER_PASSCODE}
          <br />
          This gate is front-end only: the passcode is compiled into the
          JavaScript bundle, so it keeps honest visitors out but is not real
          security. Change it in <code>src/config/admin.ts</code>, and move
          owner auth to a server before the store handles real orders.
        </div>
      )}
    </div>
  );
}
