import { useRef, useState } from "react";
import type { MediaKind, SlideMedia } from "../../types";
import {
  MEDIA_ACCEPT,
  MEDIA_LABELS,
  MEDIA_LIMITS,
  detectKind,
  detectKindFromSrc,
  formatBytes,
} from "../../lib/media";
import MediaFrame from "../media/MediaFrame";

/* ============================================================
   MEDIA PICKER
   One uploader for every media kind, shared by the hero editor
   and the carousel manager. Files become data URLs in this
   browser's storage — the same mechanism the logo, favicon and
   product photo uploads already use.
   ============================================================ */

interface MediaPickerProps {
  label: string;
  value: SlideMedia | null;
  onChange: (media: SlideMedia | null) => void;
  /** Extra guidance under the field. */
  help?: string;
}

export default function MediaPicker({
  label,
  value,
  onChange,
  help,
}: MediaPickerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const posterRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState("");

  const kind: MediaKind | null = value ? value.kind : null;

  const read = (file: File, onDone: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => onDone(String(reader.result));
    reader.onerror = () => setError(`${file.name} could not be read.`);
    reader.readAsDataURL(file);
  };

  const pick = (file: File | undefined) => {
    if (!file) return;
    const detected = detectKind(file.name, file.type);
    if (!detected) {
      setError(
        `${file.name} isn't a format this site can show. Use an image, video, GIF, Lottie .json, or a .glb / .gltf model.`
      );
      return;
    }
    const cap = MEDIA_LIMITS[detected];
    if (file.size > cap) {
      // "3D model" must keep its capital D, so only the first word is lowered.
      const noun =
        detected === "model3d" ? "3D model" : MEDIA_LABELS[detected].toLowerCase();
      setError(
        `${file.name} is ${formatBytes(file.size)} — keep ${noun} files under ${formatBytes(
          cap
        )}. Media is saved into the page itself, so every visitor downloads it — keep it small.`
      );
      return;
    }
    setError(null);
    read(file, (src) =>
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
  };

  const pickPoster = (file: File | undefined) => {
    if (!file || !value) return;
    if (!file.type.startsWith("image/")) {
      setError("The still frame has to be an image.");
      return;
    }
    if (file.size > MEDIA_LIMITS.image) {
      setError(
        `Still frame is ${formatBytes(file.size)} — keep it under ${formatBytes(
          MEDIA_LIMITS.image
        )}.`
      );
      return;
    }
    setError(null);
    read(file, (src) => onChange({ ...value, poster: src }));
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
          onChange={(e) => pick(e.target.files?.[0])}
        />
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
                onChange={(e) => pickPoster(e.target.files?.[0])}
              />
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
        Uploads are saved into the slide itself, so every visitor downloads
        them with the page — for anything large, host the file
        and paste its link instead.
      </div>
    </div>
  );
}
