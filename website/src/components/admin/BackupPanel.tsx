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
  const orders = useStore((s) => s.orders);
  const accounts = useStore((s) => s.accounts);
  const restoreBackup = useStore((s) => s.restoreBackup);
  const toast = useToast();

  const [includeAccounts, setIncludeAccounts] = useState(false);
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
      orders,
      ...(includeAccounts ? { accounts } : {}),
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

  const confirmRestore = () => {
    if (!pending?.data) return;
    restoreBackup({
      catalog: pending.data.catalog,
      slides: pending.data.slides,
      settings: pending.data.settings,
      orders: pending.data.orders,
      accounts: pending.data.accounts,
    });
    setPending(null);
    if (fileRef.current) fileRef.current.value = "";
    toast("Backup restored");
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
          Your products, carousel slides, branding and orders are stored in this
          browser only. Clearing your browsing data would erase them. Download a
          backup regularly, and always before making big changes.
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
          <div className="backup-stat">
            <span className="stat-label">Orders</span>
            <span className="stat-value">{orders.length}</span>
          </div>
          <div className="backup-stat">
            <span className="stat-label">Accounts</span>
            <span className="stat-value">{accounts.length}</span>
          </div>
        </div>

        <label className="admin-check">
          <input
            type="checkbox"
            checked={includeAccounts}
            onChange={(e) => setIncludeAccounts(e.target.checked)}
          />
          Include customer accounts
        </label>
        <div className="field-help" style={{ marginBottom: 20 }}>
          Off by default. Customer accounts contain personal data, so only
          include them if you are storing the file securely.
        </div>

        <button className="btn-primary" onClick={doExport}>
          Download backup
        </button>

        <h2 className="checkout-section-title">Restore from a backup</h2>
        <p className="backup-copy">
          Restoring <strong>replaces</strong> your current products, slides,
          branding and orders with the contents of the file. It cannot be
          undone — download a backup of what you have now first.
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
              <button className="btn-primary" onClick={confirmRestore}>
                Replace everything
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
          Browsers cap storage at roughly 5 MB per site. Uploaded images and
          video count towards this and fill it fastest. If you get close to the
          limit, remove unused slide media.
        </p>
        <p className="admin-side-note">
          <strong>A backup is not a website.</strong> It restores your content
          into this browser. Customers still see the built-in catalog until the
          site is connected to a real database.
        </p>
      </aside>
    </motion.div>
  );
}
