import type { MediaKind, Slide, SlideMedia } from "../types";

/* ============================================================
   MEDIA KIND DETECTION
   One place that decides "what is this file", used by both the
   admin uploader and the renderers so they can never disagree.
   ============================================================ */

/** Extensions we render, grouped by the renderer that handles them. */
export const MEDIA_EXTENSIONS: Record<MediaKind, string[]> = {
  image: ["jpg", "jpeg", "png", "webp", "avif", "svg"],
  video: ["mp4", "webm", "mov", "m4v", "ogv"],
  animation: ["gif", "json", "lottie"],
  model3d: ["glb", "gltf"],
};

/** What the file picker will accept. */
export const MEDIA_ACCEPT =
  "image/*,video/*,.gif,.json,.lottie,.glb,.gltf,model/gltf-binary,model/gltf+json";

/** Rough upload ceilings. Media lives in this browser, so keep it modest. */
export const MEDIA_LIMITS: Record<MediaKind, number> = {
  image: 1_200_000,
  video: 2_500_000,
  animation: 1_500_000,
  model3d: 3_000_000,
};

export const MEDIA_LABELS: Record<MediaKind, string> = {
  image: "Image",
  video: "Video",
  animation: "Animation",
  model3d: "3D model",
};

function extensionOf(name: string): string {
  const clean = name.split(/[?#]/)[0];
  const dot = clean.lastIndexOf(".");
  return dot === -1 ? "" : clean.slice(dot + 1).toLowerCase();
}

/**
 * Work out which renderer a file needs.
 *
 * MIME type is checked first because it is what the browser actually knows,
 * but GLB and Lottie both commonly arrive as `application/octet-stream` or
 * `application/json`, so the extension is the deciding vote for those.
 */
export function detectKind(fileName: string, mimeType = ""): MediaKind | null {
  const ext = extensionOf(fileName);

  // Extension wins for the two formats browsers have no MIME opinion about.
  if (MEDIA_EXTENSIONS.model3d.includes(ext)) return "model3d";
  if (ext === "json" || ext === "lottie") return "animation";
  // A GIF is an image to the browser, but it needs the animation controls.
  if (ext === "gif") return "animation";

  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.includes("gltf")) return "model3d";

  if (MEDIA_EXTENSIONS.video.includes(ext)) return "video";
  if (MEDIA_EXTENSIONS.image.includes(ext)) return "image";
  return null;
}

/** Detect the kind of an already-stored source (data URL or path). */
export function detectKindFromSrc(src: string): MediaKind {
  if (src.startsWith("data:")) {
    const header = src.slice(5, src.indexOf(",")).toLowerCase();
    if (header.startsWith("video/")) return "video";
    if (header.startsWith("image/gif")) return "animation";
    if (header.startsWith("model/") || header.includes("gltf")) return "model3d";
    if (header.startsWith("application/json")) return "animation";
    if (header.startsWith("image/")) return "image";
    return "image";
  }
  return detectKind(src) ?? "image";
}

/** True when a Lottie player is needed rather than a plain <img>. */
export function isLottie(media: SlideMedia): boolean {
  if (media.kind !== "animation") return false;
  if (media.src.startsWith("data:")) {
    return media.src.slice(5, media.src.indexOf(",")).includes("json");
  }
  const ext = extensionOf(media.src);
  return ext === "json" || ext === "lottie";
}

/**
 * Read a slide's media in the current shape.
 *
 * Slides saved before the multi-media upgrade only have `media` + `mediaType`,
 * so this widens them on read rather than forcing a data migration that would
 * have to touch every stored slide.
 */
export function slideMedia(slide: Slide): SlideMedia | null {
  if (slide.richMedia) return slide.richMedia;
  if (!slide.media) return null;
  return {
    src: slide.media,
    kind: slide.mediaType === "video" ? "video" : detectKindFromSrc(slide.media),
    poster: null,
    autoRotate: true,
    interactive: true,
    loop: true,
  };
}

/** Whether this browser can run the WebGL needed for a 3D model. */
export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

/** Human-readable size for error messages. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}
