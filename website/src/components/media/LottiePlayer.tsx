import { useEffect, useRef, useState } from "react";

/* ============================================================
   LOTTIE ANIMATION PLAYER  (.json / .lottie)
   lottie-web is loaded on demand, same as the 3D viewer, so a
   site with no Lottie animations never downloads it.
   ============================================================ */

/** Longest a file may take before it is treated as broken. */
const LOAD_TIMEOUT_MS = 12000;

interface LottiePlayerProps {
  src: string;
  loop?: boolean;
  alt?: string;
  onReady?: () => void;
  onError?: (message: string) => void;
}

export default function LottiePlayer({
  src,
  loop = true,
  alt = "Animation",
  onReady,
  onError,
}: LottiePlayerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let disposed = false;
    let destroy: (() => void) | null = null;

    (async () => {
      const host = hostRef.current;
      if (!host) return;

      try {
        // "light" build: no expression evaluator, roughly half the size and
        // enough for any animation exported from After Effects normally.
        const lottie = (await import("lottie-web/build/player/lottie_light"))
          .default;
        if (disposed) return;

        /* Load and validate the JSON here rather than handing a path to the
           player. A server that answers an unknown path with an HTML page —
           any SPA host does this — returns 200, and lottie-web then sits on
           "loading" forever instead of reporting a failure. Parsing it
           ourselves turns that into a proper error. */
        let animationData: unknown;
        if (src.startsWith("data:")) {
          const comma = src.indexOf(",");
          const meta = src.slice(0, comma);
          const payload = src.slice(comma + 1);
          const json = meta.includes(";base64")
            ? atob(payload)
            : decodeURIComponent(payload);
          animationData = JSON.parse(json);
        } else {
          const res = await fetch(src);
          if (!res.ok) throw new Error(`Animation file returned ${res.status}.`);
          const text = await res.text();
          try {
            animationData = JSON.parse(text);
          } catch {
            throw new Error("That file isn't Lottie JSON.");
          }
        }
        if (disposed) return;

        // Minimum shape of a Lottie file: a version and a layer list.
        const shape = animationData as { v?: unknown; layers?: unknown };
        if (!shape || typeof shape !== "object" || !Array.isArray(shape.layers)) {
          throw new Error("That file isn't a Lottie animation.");
        }

        const reduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;

        const anim = lottie.loadAnimation({
          container: host,
          renderer: "svg",
          loop,
          // Reduced motion: show the first frame and hold it.
          autoplay: !reduced,
          animationData,
        });

        /* Backstop: if the player never reports either outcome, stop
           showing a spinner and fall back. */
        const timeout = window.setTimeout(() => {
          if (disposed) return;
          setStatus((current) => {
            if (current === "loading") {
              onError?.("The animation took too long to load.");
              return "error";
            }
            return current;
          });
        }, LOAD_TIMEOUT_MS);

        anim.addEventListener("DOMLoaded", () => {
          if (disposed) return;
          window.clearTimeout(timeout);
          setStatus("ready");
          onReady?.();
        });
        anim.addEventListener("data_failed", () => {
          if (disposed) return;
          window.clearTimeout(timeout);
          setStatus("error");
          onError?.("The animation file could not be read.");
        });

        /* Pause off-screen and in background tabs — an SVG Lottie repaints
           on every frame and is surprisingly expensive when multiplied. */
        const io = new IntersectionObserver(
          ([entry]) => {
            if (reduced) return;
            if (entry.isIntersecting) anim.play();
            else anim.pause();
          },
          { threshold: 0.01 }
        );
        io.observe(host);

        const onVisibility = () => {
          if (reduced) return;
          if (document.hidden) anim.pause();
          else anim.play();
        };
        document.addEventListener("visibilitychange", onVisibility);

        destroy = () => {
          window.clearTimeout(timeout);
          io.disconnect();
          document.removeEventListener("visibilitychange", onVisibility);
          anim.destroy();
        };
      } catch (err) {
        if (disposed) return;
        setStatus("error");
        onError?.(
          err instanceof Error ? err.message : "Animation player could not start."
        );
      }
    })();

    return () => {
      disposed = true;
      destroy?.();
    };
  }, [src, loop, onReady, onError]);

  return (
    <div className="lottie-player" role="img" aria-label={alt}>
      <div className="lottie-canvas" ref={hostRef} />
      {status === "loading" && (
        <div className="media-state" role="status">
          <span className="media-spinner" aria-hidden="true" />
          <span className="media-state-text">Loading animation…</span>
        </div>
      )}
      {status === "error" && (
        <div className="media-state media-state-error" role="alert">
          <span className="media-state-text">
            This animation can't be shown here.
          </span>
        </div>
      )}
    </div>
  );
}
