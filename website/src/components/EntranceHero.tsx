import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "../store/useStore";
import Hero from "./Hero";

/* ============================================================
   THE ENTRANCE
   One screen before the shop.

   It renders the same Hero component the home page does, given
   the entrance's own settings — so every control the owner
   already knows works here, and a change to how a hero looks
   reaches both without being made twice.

   What this file adds is only the gate: covering the shop,
   remembering that you came through, and getting out of the way.
   ============================================================ */

/** Remembers, for this tab only, that the visitor is already inside. */
const PASSED = "mafia:entered";

/** Whether the entrance has already been passed this visit. */
function alreadyEntered(): boolean {
  try {
    return sessionStorage.getItem(PASSED) === "1";
  } catch {
    /* Private mode, or storage refused. Showing the entrance again is
       the harmless outcome; being unable to enter would not be. */
    return false;
  }
}

export default function EntranceHero() {
  const entrance = useStore((s) => s.settings.entrance);
  const remoteStatus = useStore((s) => s.remoteStatus);

  /* Held shut until the settings arrive. Rendering the packaged default
     first would flash an entrance the owner may have turned off, or the
     wrong copy for a second — worse than a moment of nothing. */
  const settled = remoteStatus === "ready" || remoteStatus === "offline";

  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!settled) return;
    if (!entrance.enabled) {
      setOpen(false);
      return;
    }
    setOpen(!(entrance.showOncePerSession && alreadyEntered()));
  }, [settled, entrance.enabled, entrance.showOncePerSession]);

  const enter = useCallback(() => {
    try {
      sessionStorage.setItem(PASSED, "1");
    } catch {
      /* Not being able to remember only means it shows again. */
    }
    setOpen(false);
  }, []);

  /* The shop underneath must not scroll, or be reachable by tab, while
     the entrance covers it. */
  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);

  /* Escape is the way out of anything that covers the page. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") enter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, enter]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="entrance"
          role="dialog"
          aria-modal="true"
          aria-label="Welcome"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          /* Lifting away rather than fading in place: the shop is
             already behind it, so the entrance should feel like a
             curtain going up. */
          exit={{ opacity: 0, y: "-6%" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <Hero hero={entrance} onCta={enter} ctaAsButton />
          <button className="entrance-skip" onClick={enter}>
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
