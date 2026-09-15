import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useStore } from "../store/useStore";
import { useToast } from "../components/Toast";
import PasswordField from "../components/PasswordField";
import { requestPasswordReset } from "../lib/authApi";

type Mode = "signin" | "signup" | "reset";

export default function SignIn() {
  const [mode, setMode] = useState<Mode>(
    /* The expired-link page sends people back here with ?reset=1, so they
       land on the request form rather than on a sign-in they cannot do. */
    () =>
      new URLSearchParams(window.location.search).get("reset")
        ? "reset"
        : "signin"
  );
  /* Shown after a reset email goes out. Deliberately the same message
     whether or not that address has an account — saying "no account with
     that email" hands a stranger a way to test which ones exist. */
  const [resetSent, setResetSent] = useState(false);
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
    setResetSent(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "reset") {
        const problem = await requestPasswordReset(email);
        /* A failure here is a real one — a bad address, or the mail
           service refusing — so it is worth showing. "That address has
           no account" is not among the things it reports. */
        if (problem) {
          setError(problem);
          return;
        }
        setResetSent(true);
        return;
      }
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
            {mode === "signin"
              ? "Sign In"
              : mode === "signup"
              ? "Create Account"
              : "Reset Password"}
          </h1>
          <div className="page-subtitle">
            {mode === "signin"
              ? "Welcome back to the family."
              : mode === "signup"
              ? "Save your details, track orders, keep a wishlist."
              : "We will email you a link to set a new one."}
          </div>
        </div>
      </div>

      {/* Resetting is a side path, not a third tab. Showing the pair with
          neither one active would say the person is somewhere they are not. */}
      {mode !== "reset" && (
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
      )}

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

        {mode !== "reset" && (
        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          help={mode === "signup" ? "At least 8 characters." : undefined}
        />
        )}

        {mode === "signup" && (
          <PasswordField
            id="confirm"
            label="Confirm password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
          />
        )}

        {/* Forgotten passwords were a dead end: the email was written
            but nothing offered it. */}
        {mode === "signin" && (
          <div className="auth-foot" style={{ marginTop: 4 }}>
            <button type="button" onClick={() => switchMode("reset")}>
              Forgot your password?
            </button>
          </div>
        )}

        {error && <div className="field-error">{error}</div>}

        {resetSent && (
          <div className="notice-box" role="status">
            If an account exists for that address, a link is on its way. It
            works once and expires shortly, so open it soon.
          </div>
        )}

        <button
          className="btn-primary"
          type="submit"
          disabled={busy || (mode === "reset" && resetSent)}
        >
          {busy
            ? "Working…"
            : mode === "signin"
            ? "Sign in"
            : mode === "signup"
            ? "Create account"
            : resetSent
            ? "Link sent"
            : "Email me a link"}
        </button>

        <div className="auth-foot">
          {mode === "reset" ? (
            <>
              Remembered it?{" "}
              <button type="button" onClick={() => switchMode("signin")}>
                Sign in
              </button>
            </>
          ) : mode === "signin" ? (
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
