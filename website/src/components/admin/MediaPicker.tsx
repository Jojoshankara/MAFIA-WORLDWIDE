import { useRef, useState } from "react";
import type { MediaKind, SlideMedia } from "../../types";
import {
  MEDIA_ACCEPT,
  MEDIA_LABELS,
  detectKindFromSrc,
} from "../../lib/media";
import { UploadError, uploadMedia } from "../../lib/mediaStorage";
import MediaFrame from "../media/MediaFrame";

/* ============================================================
   MEDIA PICKER
   One uploader for every media kind, shared by the hero editor
   and the carousel manager. Files go to the shop's storage
   bucket and what is kept here is the URL, so a large hero video
   no longer has to fit inside a row — or inside this browser.
   ============================================================ */

interface MediaPickerProps {
  label: string;
  value: SlideMedia | null;
  onChange: (media: SlideMedia | null) => void;
  /** Extra guidance under the field. */
  help?: string;
  /** Groups uploads inside the bucket: "hero", "slides", "branding". */
  folder?: string;
}

export default function MediaPicker({
  label,
  value,
  onChange,
  help,
  folder = "slides",
}: MediaPickerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const posterRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState("");
  /** What is uploading, so the owner is not left wondering. */
  const [busy, setBusy] = useState<"media" | "poster" | null>(null);

  const kind: MediaKind | null = value ? value.kind : null;

  /** Every upload reports its own failure. Silence was the old bug. */
  const send = async (file: File, run: (url: string, k: MediaKind) => void) => {
    try {
      const { url, kind: detected } = await uploadMedia(file, folder);
      setError(null);
      run(url, detected);
    } catch (err) {
      setError(
        err instanceof UploadError || err instanceof Error
          ? err.message
          : `${file.name} could not be uploaded.`
      );
    }
  };

  const pick = async (file: File | undefined) => {
    if (!file || busy) return;
    setBusy("media");
    await send(file, (src, detected) =>
      onChange({
        src,
        kind: detected,
        poster: value?.poster ?? null,
        alt: value?.alt ?? "",
        autoRotate: value?.autoRotate ?? true,
        interactive: value?.interactive ?? true,
        loop: value?.loop ?? true,
      })
    );
    setBusy(null);
  };

  const pickPoster = async (file: File | undefined) => {
    if (!file || !value || busy) return;
    if (!file.type.startsWith("image/")) {
      setError("The still frame has to be an image.");
      return;
    }
    setBusy("poster");
    await send(file, (src) => onChange({ ...value, poster: src }));
    setBusy(null);
  };

  /* A hosted file avoids the browser storage limit entirely — the right
     answer for a large .glb or a video. */
  const applyUrl = () => {
    const src = urlDraft.trim();
    if (!src) return;
    setError(null);
    onChange({
      src,
      kind: detectKindFromSrc(src),
      poster: value?.poster ?? null,
      alt: value?.alt ?? "",
      autoRotate: true,
      interactive: true,
      loop: true,
    });
    setUrlDraft("");
  };

  const clear = () => {
    onChange(null);
    setError(null);
    if (fileRef.current) fileRef.current.value = "";
    if (posterRef.current) posterRef.current.value = "";
  };

  return (
    <div className="media-picker">
      <label className="media-picker-label">{label}</label>

      {value && (
        <div className="media-picker-preview">
          <MediaFrame media={value} fit="contain" eager />
          <span className="media-picker-kind">{MEDIA_LABELS[value.kind]}</span>
        </div>
      )}

      <div className="media-picker-controls">
        <input
          ref={fileRef}
          type="file"
          accept={MEDIA_ACCEPT}
          className="admin-file"
          disabled={busy !== null}
          onChange={(e) => void pick(e.target.files?.[0])}
        />
        {busy === "media" && (
          <span className="media-picker-kind">Uploading…</span>
        )}
        {value && (
          <button type="button" className="link-btn" onClick={clear}>
            Remove media
          </button>
        )}
      </div>

      <div className="media-picker-url">
        <input
          type="url"
          value={urlDraft}
          placeholder="…or paste a URL / path, e.g. /models/cap.glb"
          onChange={(e) => setUrlDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              applyUrl();
            }
          }}
        />
        <button
          type="button"
          className="chip"
          onClick={applyUrl}
          disabled={!urlDraft.trim()}
        >
          Use link
        </button>
      </div>

      {error && <div className="field-error">{error}</div>}

      {/* Per-kind options. Only what actually applies is shown. */}
      {value && (
        <div className="media-picker-options">
          <div className="form-group">
            <label>Description for screen readers</label>
            <input
              value={value.alt ?? ""}
              placeholder="What this shows, in a few words"
              onChange={(e) => onChange({ ...value, alt: e.target.value })}
            />
          </div>

          {(kind === "video" || kind === "model3d") && (
            <div className="form-group">
              <label>Still frame (shown while loading, and if it fails)</label>
              <input
                ref={posterRef}
                type="file"
                accept="image/*"
                className="admin-file"
                disabled={busy !== null}
                onChange={(e) => void pickPoster(e.target.files?.[0])}
              />
              {busy === "poster" && <div className="field-help">Uploading…</div>}
              {value.poster && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => onChange({ ...value, poster: null })}
                >
                  Remove still frame
                </button>
              )}
            </div>
          )}

          {(kind === "video" || kind === "animation") && (
            <label className="admin-check">
              <input
                type="checkbox"
                checked={value.loop ?? true}
                onChange={(e) => onChange({ ...value, loop: e.target.checked })}
              />
              Loop playback
            </label>
          )}

          {kind === "model3d" && (
            <>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={value.interactive ?? true}
                  onChange={(e) =>
                    onChange({ ...value, interactive: e.target.checked })
                  }
                />
                Let visitors turn and zoom the model
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={value.autoRotate ?? true}
                  onChange={(e) =>
                    onChange({ ...value, autoRotate: e.target.checked })
                  }
                />
                Rotate on its own when nobody is dragging
              </label>
            </>
          )}
        </div>
      )}

      <div className="field-help">
        {help ??
          "Images, video, GIFs, Lottie .json animations and .glb / .gltf 3D models."}{" "}
        Uploads go to the shop's own media library, so they are not limited
        by this browser and every visitor gets them from a cache rather than
        inside the page. Or paste a link to a file hosted elsewhere.
      </div>
    </div>
  );
}
