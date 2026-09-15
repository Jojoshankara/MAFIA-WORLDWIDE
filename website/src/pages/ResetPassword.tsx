import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { completePasswordReset, hasRecoverySession } from "../lib/authApi";
import { supabaseConfigured } from "../lib/supabase";
import PasswordField from "../components/PasswordField";
import { useToast } from "../components/Toast";

/* ============================================================
   SET A NEW PASSWORD
   Where the link in the reset email lands.

   Opening that link signs the person in already — Supabase
   exchanges the token in the URL for a session before this page
   renders. That session is the only authority behind the change,
   and it was granted by nothing more than access to an inbox, so
   this page offers exactly one thing and no way into the shop.

   Both fields can be read back. Setting a password you cannot
   see, twice, and being told only afterwards that they did not
   match, is the worst version of this form.
   ============================================================ */

type State = "checking" | "ready" | "expired" | "done";

export default function ResetPassword() {
  const [state, setState] = useState<State>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    document.title = "Set a New Password — MAFIA WORLDWIDE";
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) {
      setState("expired");
      return;
    }
    let live = true;
    /* The client is still exchanging the token in the URL when this
       mounts, so one look is not enough — give it a moment before
       calling the link dead. */
    const check = async (attempt = 0) => {
      const ok = await hasRecoverySession();
      if (!live) return;
      if (ok) {
        setState("ready");
        return;
      }
      if (attempt < 6) {
        setTimeout(() => void check(attempt + 1), 400);
        return;
      }
      setState("expired");
    };
    void check();
    return () => {
      live = false;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Those two passwords are not the same.");
      return;
    }

    setBusy(true);
    try {
      const problem = await completePasswordReset(password);
      if (problem) {
        setError(problem);
        return;
      }
      setState("done");
      toast("Password changed");
    } finally {
      setBusy(false);
    }
  };

  /* ---------- while the link is being checked ---------- */
  if (state === "checking") {
    return (
      <div className="page-inner" style={{ maxWidth: 560 }}>
        <div className="empty-state" aria-busy="true">
          <div className="empty-sub">Checking your link…</div>
        </div>
      </div>
    );
  }

  /* ---------- the link is no longer good ---------- */
  if (state === "expired") {
    return (
      <div className="page-inner" style={{ maxWidth: 560 }}>
        <div className="page-head">
          <div>
            <h1 className="page-title">Link expired</h1>
            <div className="page-subtitle">
              Reset links are single use and time limited, which is what stops
              an old email in someone else's hands from opening your account.
            </div>
          </div>
        </div>
        <div className="auth-card">
          <p className="backup-copy">
            Ask for a new one and it will arrive in a moment.
          </p>
          <Link
            to="/signin?reset=1"
            className="btn-primary"
            style={{
              display: "block",
              lineHeight: "48px",
              textAlign: "center",
              textDecoration: "none",
            }}
          >
            Send a new link
          </Link>
        </div>
      </div>
    );
  }

  /* ---------- changed ---------- */
  if (state === "done") {
    return (
      <div className="page-inner" style={{ maxWidth: 560 }}>
        <div className="page-head">
          <div>
            <h1 className="page-title">Password changed</h1>
            <div className="page-subtitle">
              You are signed in on this device. Anywhere else stays signed in
              too — sign out from your account page if you would rather not.
            </div>
          </div>
        </div>
        <div className="auth-card">
          <button
            className="btn-primary"
            onClick={() => navigate("/account", { replace: true })}
          >
            Go to your account
          </button>
        </div>
      </div>
    );
  }

  /* ---------- the form ---------- */
  return (
    <div className="page-inner" style={{ maxWidth: 560 }}>
      <div className="page-head">
        <div>
          <h1 className="page-title">Set a new password</h1>
          <div className="page-subtitle">
            Pick something you have not used on another site.
          </div>
        </div>
      </div>

      <motion.form
        className="auth-card"
        onSubmit={submit}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <PasswordField
          id="new-password"
          label="New password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          help="At least 8 characters."
          invalid={Boolean(error)}
        />

        <PasswordField
          id="confirm-password"
          label="Confirm new password"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          invalid={Boolean(error)}
        />

        {error && <div className="field-error">{error}</div>}

        <button
          className="btn-primary"
          type="submit"
          disabled={busy || !password || !confirm}
        >
          {busy ? "Saving…" : "Change password"}
        </button>
      </motion.form>
    </div>
  );
}
