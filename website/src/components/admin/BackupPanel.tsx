import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { useStore } from "../../store/useStore";
import { useToast } from "../Toast";
import {
  BACKUP_FORMAT,
  downloadBackup,
  storageUsage,
  validateBackup,
  type BackupFile,
  type ValidationResult,
} from "../../lib/backup";

export default function BackupPanel() {
  const catalog = useStore((s) => s.catalog);
  const slides = useStore((s) => s.slides);
  const settings = useStore((s) => s.settings);
  const restoreBackup = useStore((s) => s.restoreBackup);
  const toast = useToast();
  const [pending, setPending] = useState<ValidationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const usage = storageUsage();
  const mb = (usage.bytes / 1_048_576).toFixed(2);

  const doExport = () => {
    const file: BackupFile = {
      format: BACKUP_FORMAT,
      exportedAt: new Date().toISOString(),
      app: "mafia-worldwide",
      catalog,
      slides,
      settings,
      // Orders are not exported. They hold customers' names, phone numbers
      // and addresses, and a file of those sitting in Downloads is a
      // liability, not a safeguard. They are in the database, backed up there.
      orders: [],
    };
    downloadBackup(file);
    toast("Backup downloaded");
  };

  const pickFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setPending(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const result = validateBackup(parsed);
        if (!result.ok) {
          setError(result.error ?? "That backup could not be read.");
          return;
        }
        // Show what it contains and wait for confirmation — restoring
        // replaces everything and cannot be undone.
        setPending(result);
      } catch {
        setError("That file is not valid JSON. Choose a backup .json file.");
      }
    };
    reader.readAsText(file);
  };

  const [restoring, setRestoring] = useState(false);

  const confirmRestore = async () => {
    if (!pending?.data || restoring) return;
    setRestoring(true);
    try {
      const { updated, inserted } = await restoreBackup({
        catalog: pending.data.catalog,
        slides: pending.data.slides,
        settings: pending.data.settings,
      });
      setPending(null);
      if (fileRef.current) fileRef.current.value = "";
      toast(
        `Restored — ${updated} piece${updated === 1 ? "" : "s"} updated, ` +
          `${inserted} added`
      );
    } catch (err) {
      /* Saying "restored" after a failed write would leave the owner
         believing the shop holds something it does not. */
      setError(
        err instanceof Error && err.message
          ? `Restore failed: ${err.message}`
          : "Restore failed. Nothing was changed."
      );
    } finally {
      setRestoring(false);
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
        <h2 className="checkout-section-title">Save a backup</h2>
        <p className="backup-copy">
          Your products, carousel slides and branding live in the shop's
          database, which is backed up by the host. This file is your own
          copy — take one before any big change, so you can put the shop back
          the way it was without waiting on anybody.
        </p>

        <div className="backup-stats">
          <div className="backup-stat">
            <span className="stat-label">Products</span>
            <span className="stat-value">{catalog.length}</span>
          </div>
          <div className="backup-stat">
            <span className="stat-label">Slides</span>
            <span className="stat-value">{slides.length}</span>
          </div>

        </div>
        <div className="field-help" style={{ marginBottom: 20 }}>
          Customer accounts and orders are not in this file. They hold names,
          addresses and phone numbers, and they are already kept and backed up
          on the server — a copy in your downloads would be a liability.
        </div>

        <button className="btn-primary" onClick={doExport}>
          Download backup
        </button>

        <h2 className="checkout-section-title">Restore from a backup</h2>
        <p className="backup-copy">
          Restoring writes the file back to the shop's database, so every
          visitor sees the result. Slides and branding are <strong>replaced</strong>.
          Pieces are matched by their web address: one already in the shop is
          overwritten, one that is not is added. Pieces missing from the file
          are left alone rather than deleted, because orders refer to them.
          This cannot be undone — download a backup of what you have now first.
        </p>

        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="admin-file"
          onChange={(e) => pickFile(e.target.files?.[0])}
          aria-label="Choose a backup file"
        />

        {error && <div className="field-error">{error}</div>}

        {pending?.ok && (
          <div className="backup-confirm">
            <div className="backup-confirm-title">Ready to restore</div>
            <div className="admin-piece-meta">
              Contains {pending.summary}
              {pending.data?.exportedAt !== "unknown" && (
                <> · saved {new Date(pending.data!.exportedAt).toLocaleString("en-GB")}</>
              )}
            </div>
            <div className="checkout-actions">
              <button
                className="btn-ghost"
                onClick={() => {
                  setPending(null);
                  if (fileRef.current) fileRef.current.value = "";
                }}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={() => void confirmRestore()}
                disabled={restoring}
              >
                {restoring ? "Restoring…" : "Restore to the shop"}
              </button>
            </div>
          </div>
        )}
      </div>

      <aside className="admin-form-side">
        <h3 className="summary-title">Storage used</h3>
        <div className="storage-bar">
          <span style={{ width: `${usage.percent}%` }} />
        </div>
        <div className="admin-piece-meta" style={{ marginTop: 8 }}>
          {mb} MB of about 5 MB ({usage.percent.toFixed(0)}%)
        </div>
        <p className="admin-side-note">
          This measures what is kept on <em>this device</em> — your cart,
          wishlist and sign-in. Your products and slides are not in here; they
          are in the database and are not limited by it.
        </p>
      </aside>
    </motion.div>
  );
}
