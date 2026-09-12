/* ============================================================
   SAFE STORAGE
   localStorage that says something when it fails.

   Everything this site knows lives in localStorage. When a write
   is refused — the quota is full, or the browser is in a mode
   that forbids it — the failure was silent: the app carried on
   with the change held in memory, looking saved, and it was gone
   on the next reload. An owner who had just added twenty
   products would lose all of them without a word.

   This wraps the store's storage so a refused write is noticed
   and announced, once, to whoever is watching.
   ============================================================ */

/** Raised when a write is refused. Carries the reason, for the banner. */
export type StorageFailure = "quota" | "unavailable";

const listeners = new Set<(reason: StorageFailure) => void>();
let lastFailure: StorageFailure | null = null;

/** Told when a save is refused. Returns an unsubscribe. */
export function onStorageFailure(fn: (reason: StorageFailure) => void): () => void {
  listeners.add(fn);
  // A failure that happened before anyone was listening still matters.
  if (lastFailure) fn(lastFailure);
  return () => {
    listeners.delete(fn);
  };
}

/** Cleared once a write succeeds again, so the warning can go away. */
export function clearStorageFailure() {
  lastFailure = null;
}

function report(reason: StorageFailure) {
  lastFailure = reason;
  listeners.forEach((fn) => fn(reason));
}

/** True for the various shapes browsers use to signal a full quota. */
function isQuotaError(err: unknown): boolean {
  if (!(err instanceof DOMException)) return false;
  return (
    err.name === "QuotaExceededError" ||
    // Firefox
    err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    err.code === 22 ||
    err.code === 1014
  );
}

export const safeStorage: Storage = {
  get length() {
    try {
      return localStorage.length;
    } catch {
      return 0;
    }
  },
  key(index: number) {
    try {
      return localStorage.key(index);
    } catch {
      return null;
    }
  },
  getItem(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      // Private mode, or storage blocked by policy. The site still works;
      // it just starts from the packaged defaults.
      report("unavailable");
      return null;
    }
  },
  setItem(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
      // A success means whatever went wrong before has passed.
      if (lastFailure) clearStorageFailure();
    } catch (err) {
      report(isQuotaError(err) ? "quota" : "unavailable");
    }
  },
  removeItem(key: string) {
    try {
      localStorage.removeItem(key);
    } catch {
      report("unavailable");
    }
  },
  clear() {
    try {
      localStorage.clear();
    } catch {
      report("unavailable");
    }
  },
};

/* ============================================================
   RECLAIMING SPACE FROM THE OLD BUILD
   Before the shop moved to Postgres, the entire catalogue —
   including every product photograph and hero video as base64 —
   was written to localStorage under this key. Browsers cap that
   at about 5 MB, and once it was full every later write was
   refused: uploads stopped saving and the banner said so.

   A browser that ran that build still holds the blob, and
   nothing shrinks it on its own, because the store only ever
   overwrites the key when something it still keeps changes.
   This trims it once, on the way past, keeping only the few
   fields that genuinely belong to this device.
   ============================================================ */

/** What the store still keeps locally. Everything else is the server's. */
const KEEP = ["theme", "cart", "wishlist", "recentlyViewed", "promo"];

/** Beyond this, the value can only be data from the old build. */
const IMPLAUSIBLE_BYTES = 64_000;

export function reclaimLegacyStorage(key: string): void {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return; // Storage unavailable; nothing to reclaim.
  }
  if (!raw || raw.length < IMPLAUSIBLE_BYTES) return;

  try {
    const parsed = JSON.parse(raw) as { state?: Record<string, unknown> };
    const state = parsed.state ?? {};
    const kept: Record<string, unknown> = {};
    for (const field of KEEP) {
      if (field in state) kept[field] = state[field];
    }
    // The version is deliberately left as it was, so the store's own
    // migrations still run on what is kept.
    localStorage.setItem(
      key,
      JSON.stringify({ ...parsed, state: kept })
    );
    console.info(
      `[storage] reclaimed ${(raw.length / 1024).toFixed(
        0
      )}KB left behind by an earlier version`
    );
  } catch {
    /* Unreadable, and too large to be anything this version wrote. Dropping
       it costs a cart; keeping it costs every future save. */
    try {
      localStorage.removeItem(key);
    } catch {
      /* Nothing further to try. */
    }
  }
}
