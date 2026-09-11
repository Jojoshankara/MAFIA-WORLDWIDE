import type { Account, Order, Product, SiteSettings, Slide } from "../types";

/** Bump when the backup file shape changes. */
export const BACKUP_FORMAT = 1;

export interface BackupFile {
  format: number;
  exportedAt: string;
  app: "mafia-worldwide";
  catalog: Product[];
  slides: Slide[];
  settings: SiteSettings;
  orders: Order[];
  /** Omitted unless the owner explicitly opts in — contains customer data. */
  accounts?: Account[];
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
  data?: BackupFile;
  summary?: string;
}

/**
 * Validate an uploaded backup before letting it near the store. Importing an
 * unchecked file would silently corrupt the catalog, so every field the app
 * relies on is confirmed present and the right shape first.
 */
export function validateBackup(raw: unknown): ValidationResult {
  if (typeof raw !== "object" || raw === null)
    return { ok: false, error: "That file is not a backup — it is not valid JSON data." };

  const f = raw as Partial<BackupFile>;

  if (f.app !== "mafia-worldwide")
    return { ok: false, error: "That backup is from a different website." };

  if (typeof f.format !== "number")
    return { ok: false, error: "Backup is missing its format version." };

  if (f.format > BACKUP_FORMAT)
    return {
      ok: false,
      error: `Backup was made by a newer version of the site (format ${f.format}). Update the site first.`,
    };

  if (!Array.isArray(f.catalog))
    return { ok: false, error: "Backup has no product list." };

  const badProduct = f.catalog.findIndex(
    (p) =>
      !p ||
      typeof p.id !== "string" ||
      typeof p.slug !== "string" ||
      typeof p.name !== "string" ||
      typeof p.price !== "number" ||
      !Array.isArray(p.sizes) ||
      !Array.isArray(p.colours)
  );
  if (badProduct !== -1)
    return {
      ok: false,
      error: `Product ${badProduct + 1} in the backup is incomplete or damaged.`,
    };

  if (!Array.isArray(f.slides))
    return { ok: false, error: "Backup has no carousel slides." };

  if (typeof f.settings !== "object" || f.settings === null)
    return { ok: false, error: "Backup has no site settings." };

  const orders = Array.isArray(f.orders) ? f.orders : [];
  const accounts = Array.isArray(f.accounts) ? f.accounts : undefined;

  return {
    ok: true,
    data: {
      format: f.format,
      exportedAt: typeof f.exportedAt === "string" ? f.exportedAt : "unknown",
      app: "mafia-worldwide",
      catalog: f.catalog,
      slides: f.slides,
      settings: f.settings as SiteSettings,
      orders,
      accounts,
    },
    /* Only what a restore will actually write. An older file may still
       carry orders and accounts; those are ignored, because both now live
       on the server and restoring a stale copy over them would lose
       whatever has happened since the file was saved. */
    summary: [
      `${f.catalog.length} products`,
      `${f.slides.length} slides`,
      "branding and carousel settings",
      orders.length || accounts?.length
        ? "(orders and accounts in this file are ignored)"
        : null,
    ]
      .filter(Boolean)
      .join(" · "),
  };
}

/** Trigger a browser download of the backup as a .json file. */
export function downloadBackup(file: BackupFile) {
  const blob = new Blob([JSON.stringify(file, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  a.href = url;
  a.download = `mafia-worldwide-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Release the object URL on the next tick, once the download has started.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Rough byte size of what is currently held in localStorage. */
export function storageUsage(): { bytes: number; percent: number } {
  let bytes = 0;
  try {
    for (const k in localStorage) {
      if (Object.prototype.hasOwnProperty.call(localStorage, k))
        bytes += (localStorage[k]?.length ?? 0) + k.length;
    }
  } catch {
    /* storage unavailable */
  }
  // Browsers typically allow ~5MB per origin.
  return { bytes, percent: Math.min((bytes / (5 * 1024 * 1024)) * 100, 100) };
}
