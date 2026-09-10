import { useEffect, useRef, useState } from "react";

/* ============================================================
   3D MODEL VIEWER  (.glb / .gltf)
   three.js is ~600KB, so this whole file is behind a dynamic
   import — it is only fetched when a slide actually holds a
   model, and never enters the main bundle.
   ============================================================ */

/** Longest a model may take before it is treated as broken. */
const LOAD_TIMEOUT_MS = 20000;

interface ModelViewerProps {
  src: string;
  /** Spin gently when nobody is dragging. */
  autoRotate?: boolean;
  /** Allow orbit / zoom / touch. Off makes it a moving picture. */
  interactive?: boolean;
  /** Shown while the model downloads and if it fails. */
  poster?: string | null;
  alt?: string;
  /** Told when loading finishes, so the frame can drop its spinner. */
  onReady?: () => void;
  onError?: (message: string) => void;
}

export default function ModelViewer({
  src,
  autoRotate = true,
  interactive = true,
  poster,
  alt = "3D model",
  onReady,
  onError,
}: ModelViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let disposed = false;
    /* Everything the effect creates is captured here so the cleanup can
       release GPU memory — a leaked WebGL context is not garbage collected
       and browsers only allow a handful at a time. */
    let cleanup: (() => void) | null = null;

    (async () => {
      const host = hostRef.current;
      if (!host) return;

      try {
        const [THREE, { GLTFLoader }, { OrbitControls }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/controls/OrbitControls.js"),
        ]);
        if (disposed) return;

        const width = host.clientWidth || 400;
        const height = host.clientHeight || 400;

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });
        // Cap the pixel ratio: a 3x phone screen triples the fragment work
        // for a difference nobody can see at this size.
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(width, height);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.style.display = "block";
        renderer.domElement.setAttribute("role", "img");
        renderer.domElement.setAttribute("aria-label", alt);
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        camera.position.set(0, 0, 4);

        // Neutral three-point-ish lighting: the garment colours have to read
        // truthfully, so nothing here is tinted.
        scene.add(new THREE.AmbientLight(0xffffff, 1.1));
        const key = new THREE.DirectionalLight(0xffffff, 1.6);
        key.position.set(3, 5, 4);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xffffff, 0.7);
        rim.position.set(-4, 2, -3);
        scene.add(rim);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.enablePan = false;
        controls.enabled = interactive;
        controls.enableZoom = interactive;
        // Touch: one finger orbits, two fingers zoom. Without this a drag on
        // the model would scroll the page instead of turning the object.
        controls.touches = {
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        };
        controls.autoRotate = autoRotate;
        controls.autoRotateSpeed = 1.4;

        const reduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        if (reduced) controls.autoRotate = false;

        /* Backstop: a host that answers an unknown path with an HTML page
           returns 200, so the loader can stall rather than fail. Without
           this the spinner would run forever. */
        const timeout = window.setTimeout(() => {
          if (disposed) return;
          setStatus((current) => {
            if (current === "loading") {
              onError?.("The model took too long to load.");
              return "error";
            }
            return current;
          });
        }, LOAD_TIMEOUT_MS);

        const loader = new GLTFLoader();
        loader.load(
          src,
          (gltf) => {
            if (disposed) return;
            window.clearTimeout(timeout);
            const model = gltf.scene;

            // Frame the model: centre it on the origin and pull the camera
            // back far enough that any size of asset fills the view the same.
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const centre = box.getCenter(new THREE.Vector3());
            model.position.sub(centre);
            const largest = Math.max(size.x, size.y, size.z) || 1;
            const distance =
              (largest / 2 / Math.tan((camera.fov * Math.PI) / 360)) * 1.6;
            camera.position.set(0, 0, distance);
            camera.near = distance / 100;
            camera.far = distance * 100;
            camera.updateProjectionMatrix();
            controls.minDistance = distance * 0.4;
            controls.maxDistance = distance * 2.5;
            controls.target.set(0, 0, 0);
            controls.update();

            scene.add(model);
            setStatus("ready");
            onReady?.();
          },
          (event) => {
            if (event.total > 0) {
              setProgress(Math.round((event.loaded / event.total) * 100));
            }
          },
          (err) => {
            if (disposed) return;
            window.clearTimeout(timeout);
            const text =
              err instanceof Error ? err.message : "The model could not be read.";
            setMessage(text);
            setStatus("error");
            onError?.(text);
          }
        );

        /* Render only while the model is actually on screen. A carousel of
           models would otherwise run every WebGL loop at once. */
        let visible = true;
        const io = new IntersectionObserver(
          ([entry]) => {
            visible = entry.isIntersecting;
          },
          { threshold: 0.01 }
        );
        io.observe(host);

        let raf = 0;
        const tick = () => {
          raf = requestAnimationFrame(tick);
          if (!visible || document.hidden) return;
          controls.update();
          renderer.render(scene, camera);
        };
        raf = requestAnimationFrame(tick);

        const onResize = () => {
          const w = host.clientWidth || 400;
          const h = host.clientHeight || 400;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };
        const ro = new ResizeObserver(onResize);
        ro.observe(host);

        cleanup = () => {
          window.clearTimeout(timeout);
          cancelAnimationFrame(raf);
          io.disconnect();
          ro.disconnect();
          controls.dispose();
          scene.traverse((obj) => {
            const mesh = obj as { geometry?: { dispose(): void }; material?: unknown };
            mesh.geometry?.dispose();
            const material = mesh.material;
            if (Array.isArray(material)) {
              material.forEach((m) => (m as { dispose(): void }).dispose());
            } else if (material) {
              (material as { dispose(): void }).dispose();
            }
          });
          renderer.dispose();
          // Frees the GPU context immediately rather than waiting for GC.
          renderer.forceContextLoss();
          if (renderer.domElement.parentNode === host) {
            host.removeChild(renderer.domElement);
          }
        };
      } catch (err) {
        if (disposed) return;
        const text =
          err instanceof Error ? err.message : "3D viewer could not start.";
        setMessage(text);
        setStatus("error");
        onError?.(text);
      }
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [src, autoRotate, interactive, alt, onReady, onError]);

  return (
    <div className="model-viewer">
      <div className="model-viewer-canvas" ref={hostRef} />

      {status === "loading" && (
        <div className="media-state" role="status">
          {poster && <img className="media-state-poster" src={poster} alt="" />}
          <span className="media-spinner" aria-hidden="true" />
          <span className="media-state-text">
            Loading 3D model{progress > 0 ? ` · ${progress}%` : "…"}
          </span>
        </div>
      )}

      {status === "error" && (
        <div className="media-state media-state-error" role="alert">
          {poster ? (
            <img className="media-state-poster shown" src={poster} alt={alt} />
          ) : (
            <span className="media-state-text">
              This 3D model can't be shown here.
              <span className="media-state-sub">{message}</span>
            </span>
          )}
        </div>
      )}

      {status === "ready" && interactive && (
        <span className="model-hint" aria-hidden="true">
          Drag to turn · pinch or scroll to zoom
        </span>
      )}
    </div>
  );
}
