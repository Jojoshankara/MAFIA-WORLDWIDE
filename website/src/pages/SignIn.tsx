import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useStore } from "../store/useStore";
import { useToast } from "../components/Toast";

type Mode = "signin" | "signup";

export default function SignIn() {
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signIn = useStore((s) => s.signIn);
  const signUp = useStore((s) => s.signUp);
  const session = useStore((s) => s.session);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    document.title = "Sign In — MAFIA WORLDWIDE";
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (session?.role === "customer") navigate("/account", { replace: true });
  }, [session, navigate]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setPassword("");
    setConfirm("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup" && password !== confirm) {
        setError("Passwords do not match");
        return;
      }
      const problem =
        mode === "signin"
          ? await signIn(email, password)
          : await signUp(name, email, password);
      if (problem) {
        setError(problem);
        return;
      }
      toast(mode === "signin" ? "Signed in" : "Account created");
      navigate("/account");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-inner" style={{ maxWidth: 560 }}>
      <div className="page-head">
        <div>
          <h1 className="page-title">
            {mode === "signin" ? "Sign In" : "Create Account"}
          </h1>
          <div className="page-subtitle">
            {mode === "signin"
              ? "Welcome back to the family."
              : "Save your details, track orders, keep a wishlist."}
          </div>
        </div>
      </div>

      <div className="auth-tabs">
        <button
          className={`auth-tab${mode === "signin" ? " active" : ""}`}
          onClick={() => switchMode("signin")}
          type="button"
        >
          Sign in
        </button>
        <button
          className={`auth-tab${mode === "signup" ? " active" : ""}`}
          onClick={() => switchMode("signup")}
          type="button"
        >
          Create account
        </button>
      </div>

      <motion.form
        key={mode}
        className="auth-card"
        onSubmit={submit}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        {mode === "signup" && (
          <div className="form-group">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={
              mode === "signin" ? "current-password" : "new-password"
            }
          />
          {mode === "signup" && (
            <div className="field-help">At least 8 characters.</div>
          )}
        </div>

        {mode === "signup" && (
          <div className="form-group">
            <label htmlFor="confirm">Confirm password</label>
            <input
              id="confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
            />
          </div>
        )}

        {error && <div className="field-error">{error}</div>}

        <button className="btn-primary" type="submit" disabled={busy}>
          {busy
            ? "Working…"
            : mode === "signin"
            ? "Sign in"
            : "Create account"}
        </button>

        <div className="auth-foot">
          {mode === "signin" ? (
            <>
              No account?{" "}
              <button type="button" onClick={() => switchMode("signup")}>
                Create one
              </button>
            </>
          ) : (
            <>
              Already registered?{" "}
              <button type="button" onClick={() => switchMode("signin")}>
                Sign in
              </button>
            </>
          )}
        </div>
      </motion.form>

      <div className="auth-note">
        Your account is held securely on the shop's server. Your password is
        never seen or stored by this website.{" "}
        <Link to="/admin/login">Owner sign in</Link>
      </div>
    </div>
  );
}
