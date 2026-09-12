import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { DEFAULT_SETTINGS, useStore } from "../../store/useStore";
import { useToast } from "../Toast";
import type { SiteSettings } from "../../types";
import { uploadMedia } from "../../lib/mediaStorage";

const MAX_LOGO_BYTES = 400_000;

/** Copy fields, in the order they appear on the site. */
const TEXT_FIELDS: {
  key: keyof SiteSettings;
  label: string;
  help: string;
  multiline?: boolean;
}[] = [
  {
    key: "brandName",
    label: "Brand name",
    help: "Header alt text, footer copyright and page titles.",
  },
  {
    key: "tagline",
    label: "Tagline / creed",
    help: "Shown above the runway and in the footer.",
  },
  {
    key: "runwayCue",
    label: "Runway cue",
    help: "The small prompt under the tagline on the home carousel.",
  },
  {
    key: "bannerText",
    label: "Announcement banner",
    help: "The black strip across the top of every page except home.",
  },
  {
    key: "collectionSubtitle",
    label: "Collection subtitle",
    help: "Sits under the title on every shop page.",
  },
  {
    key: "journalSubtitle",
    label: "Journal subtitle",
    help: "Sits under the Journal title.",
  },
  {
    key: "footerBlurb",
    label: "Footer blurb",
    help: "The short paragraph in the first footer column.",
    multiline: true,
  },
  {
    key: "newsletterNote",
    label: "Newsletter note",
    help: "The line under the footer signup field.",
  },
];

export default function BrandingEditor() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const resetSettings = useStore((s) => s.resetSettings);
  const toast = useToast();

  const [error, setError] = useState<string | null>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const faviconRef = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState<"logo" | "favicon" | null>(null);

  const pickAsset = async (
    which: "logo" | "favicon",
    file: File | undefined
  ) => {
    if (!file || busy) return;
    if (file.size > MAX_LOGO_BYTES) {
      setError(
        `${file.name} is ${(file.size / 1000).toFixed(
          0
        )}KB — keep brand assets under 400KB. SVG or PNG works best.`
      );
      return;
    }
    setBusy(which);
    try {
      const { url } = await uploadMedia(file, "branding");
      setError(null);
      updateSettings({ [which]: url } as Partial<SiteSettings>);
      toast(which === "logo" ? "Logo updated" : "Favicon updated");
    } catch (err) {
      // Said out loud. Silently keeping the old logo is how the owner ends
      // up believing they changed something they did not.
      setError(
        err instanceof Error ? err.message : `${file.name} could not be uploaded.`
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <motion.div
      className="branding-layout"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      <div>
        <h2 className="checkout-section-title">Site Copy</h2>

        {TEXT_FIELDS.map((f) => (
          <div className="form-group" key={f.key}>
            <label htmlFor={`set-${f.key}`}>{f.label}</label>
            {f.multiline ? (
              <textarea
                id={`set-${f.key}`}
                rows={3}
                value={String(settings[f.key] ?? "")}
                onChange={(e) =>
                  updateSettings({ [f.key]: e.target.value } as Partial<SiteSettings>)
                }
              />
            ) : (
              <input
                id={`set-${f.key}`}
                value={String(settings[f.key] ?? "")}
                onChange={(e) =>
                  updateSettings({ [f.key]: e.target.value } as Partial<SiteSettings>)
                }
              />
            )}
            <div className="field-help">{f.help}</div>
          </div>
        ))}

        <label className="admin-check">
          <input
            type="checkbox"
            checked={settings.bannerEnabled}
            onChange={(e) => updateSettings({ bannerEnabled: e.target.checked })}
          />
          Show the announcement banner
        </label>

        <div className="checkout-actions">
          <button
            className="btn-ghost"
            onClick={() => {
              resetSettings();
              if (logoRef.current) logoRef.current.value = "";
              if (faviconRef.current) faviconRef.current.value = "";
              toast("Branding reset to defaults");
            }}
          >
            Reset all to defaults
          </button>
        </div>
      </div>

      <aside className="admin-form-side">
        <h3 className="summary-title">Brand Assets</h3>

        <div className="asset-block">
          <span className="stat-label">Logo</span>
          <div className="asset-preview">
            <img src={settings.logo ?? "/mafia-mark.png"} alt="Logo preview" />
          </div>
          <input
            ref={logoRef}
            type="file"
            accept="image/*"
            className="admin-file"
            disabled={busy !== null}
            onChange={(e) => void pickAsset("logo", e.target.files?.[0])}
            aria-label="Upload logo"
          />
          {settings.logo && (
            <button
              className="link-btn"
              onClick={() => {
                updateSettings({ logo: null });
                if (logoRef.current) logoRef.current.value = "";
                toast("Reverted to packaged logo");
              }}
            >
              Revert to packaged logo
            </button>
          )}
        </div>

        <div className="asset-block">
          <span className="stat-label">Favicon</span>
          <div className="asset-preview small">
            <img
              src={settings.favicon ?? "/favicon-32.png"}
              alt="Favicon preview"
            />
          </div>
          <input
            ref={faviconRef}
            type="file"
            accept="image/*"
            className="admin-file"
            disabled={busy !== null}
            onChange={(e) => void pickAsset("favicon", e.target.files?.[0])}
            aria-label="Upload favicon"
          />
          {settings.favicon && (
            <button
              className="link-btn"
              onClick={() => {
                updateSettings({ favicon: null });
                if (faviconRef.current) faviconRef.current.value = "";
                toast("Reverted to packaged favicon");
              }}
            >
              Revert to packaged favicon
            </button>
          )}
        </div>

        {error && <div className="field-error">{error}</div>}

        <p className="admin-side-note">
          Assets go to the shop's media library and are served from there,
          cached — so keep them under
          400KB. The logo keeps its existing sizing and theme inversion, and the
          favicon updates the browser tab immediately.
        </p>
      </aside>
    </motion.div>
  );
}

export { DEFAULT_SETTINGS };
