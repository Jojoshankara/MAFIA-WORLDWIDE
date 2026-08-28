import { useEffect, useState } from "react";
import "./SplashScreen.css";

/* ─── YOUR LOGO ──────────────────────────────────────────────
   Replace the path below with your own asset. Either point at a
   file in /public (as here), or import it directly:

       import logo from "../assets/logo.png";
       const LOGO_SRC = logo;
   ───────────────────────────────────────────────────────────── */
const LOGO_SRC = "/mafia-logo.svg"; // >>> EDIT: your logo file (put it in /public).

/** Marks the splash as played for this tab. Cleared when the tab closes. */
const SESSION_KEY = "mafia-splash-played";

/** Keep in step with the CSS: overlay finishes fading at 2.8s. */
const SPLASH_MS = 2800; // >>> EDIT: total splash length. Must match the CSS timings.
/** Small buffer so unmount lands after the final frame, not during it. */
const UNMOUNT_MS = SPLASH_MS + 120;

export default function SplashScreen() {
  /* Read sessionStorage in the initialiser, not an effect — otherwise the
     overlay paints for one frame on every navigation before disappearing. */
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem(SESSION_KEY) !== "1";
    } catch {
      // Private mode / storage disabled: show it once, don't crash.
      return true;
    }
  });

  useEffect(() => {
    if (!visible) return;

    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* storage unavailable — the splash simply replays next load */
    }

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // Honour reduced-motion: hold briefly, skip the spin.
    const timer = window.setTimeout(
      () => setVisible(false),
      reduced ? 600 : UNMOUNT_MS
    );

    // Lock scrolling while the overlay is up.
    document.body.style.overflow = "hidden";

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = "";
    };
  }, [visible]);

  // Fully unmounted — nothing left in the DOM.
  if (!visible) return null;

  return (
    <div className="splash" role="presentation" aria-hidden="true">
      <img className="splash-logo" src={LOGO_SRC} alt="" draggable={false} />
    </div>
  );
}
