import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  EntranceSettings,
  CarouselSettings,
  HeroSettings,
  ImageAdjust,
  CartLine,
  Order,
  Product,
  SessionUser,
  SiteSettings,
  Slide,
} from "../types";
import { seedSlides } from "../data/slides";
import { isPlainSlide, slideForProduct } from "../lib/slides";
import { BRAND } from "../config/brand";
import { SEED_PRODUCTS, primaryImage } from "../data/products";
import { DEFAULT_CAROUSEL, DEFAULT_ENTRANCE, DEFAULT_HERO, safeCarousel } from "../config/hero";
import * as auth from "../lib/authApi";
import { reclaimLegacyStorage, safeStorage } from "../lib/safeStorage";

/* Run before the store hydrates: a browser upgrading from the pre-database
   build arrives with its storage already full, and the first thing it would
   otherwise do is fail to save. */
reclaimLegacyStorage("mafia-worldwide");
import { supabaseConfigured } from "../lib/supabase";
import {
  deleteProduct as apiDeleteProduct,
  fetchCatalog,
  fetchSettings,
  fetchSlides,
  fetchMyOrders,
  insertProduct as apiInsertProduct,
  placeOrder as apiPlaceOrder,
  saveProductPage as apiSaveProductPage,
  restoreToDatabase,
  replaceSlides as apiReplaceSlides,
  saveSettings as apiSaveSettings,
  updateProduct as apiUpdateProduct,
} from "../lib/catalogApi";

export type Theme = "light" | "dark";

/* The carousel and the branding fields save as you type. Sending each
   keystroke would mean a write per character, so the trailing edge wins:
   the last change in a burst is the one that reaches Postgres. */
const WRITE_DEBOUNCE_MS = 700;
const pendingWrites = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * Reports how a write went.
 *
 * Set once the store exists, because the store is what holds the answer.
 * A refused write used to reach `console.error` and nothing else, which the
 * owner never sees — so as far as they could tell the edit had saved.
 */
let reportSave: (state: SaveState, message?: string) => void = () => {};
type SaveState = "saving" | "saved" | "error";

/** How long a "Saved" stays up before the indicator goes quiet again. */
const SAVED_LINGER_MS = 2500;
let savedTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Turn whatever the database threw into a sentence worth reading.
 *
 * PostgREST rejects as a plain object, not an Error, so an `instanceof`
 * check alone falls through to something useless like "the shop refused
 * the change" when the database has in fact said exactly what is wrong.
 */
function describeWriteFailure(err: unknown): string {
  const e = err as { code?: string; message?: string } | null;
  const code = e?.code;

  if (code === "42501" || code === "PGRST301")
    return "You are not signed in as the owner any more — sign in again on the owner panel and redo this change.";
  if (code === "23505")
    return "Something with that name or web address already exists.";
  if (code === "23514")
    return "The database rejected one of these values as out of range.";
  if (code === "54000" || /too large|payload/i.test(e?.message ?? ""))
    return "That is too large for the shop to store. Use a smaller file.";
  if (/fetch|network|Failed to fetch/i.test(e?.message ?? ""))
    return "The shop could not be reached. Check your connection and try again.";

  return e?.message || "The shop refused the change.";
}

/** Runs a write and says how it went. Every path goes through here. */
async function runWrite(key: string, run: () => Promise<void>) {
  reportSave("saving");
  try {
    await run();
    reportSave("saved");
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => reportSave("saved", "__idle"), SAVED_LINGER_MS);
  } catch (err: unknown) {
    console.error(`[store] could not save ${key}`, err);
    reportSave("error", describeWriteFailure(err));
  }
}

function debounceWrite(key: string, run: () => Promise<void>) {
  const existing = pendingWrites.get(key);
  if (existing) clearTimeout(existing);
  pendingWrites.set(
    key,
    setTimeout(() => {
      pendingWrites.delete(key);
      void runWrite(key, run);
    }, WRITE_DEBOUNCE_MS)
  );
}

/**
 * A write the owner asked for outright — Publish, Apply — which goes at once
 * rather than waiting out a debounce they cannot see.
 *
 * Any pending debounced write for the same key is cancelled first, so a
 * keystroke from a second ago cannot land after the publish and undo it.
 */
function writeNow(key: string, run: () => Promise<void>) {
  const queued = pendingWrites.get(key);
  if (queued) {
    clearTimeout(queued);
    pendingWrites.delete(key);
  }
  void runWrite(key, run);
}

// >>> EDIT: discount codes. "percent" takes % off, "flat" gives free shipping.
const PROMO_CODES: Record<string, { type: "percent" | "flat"; value: number }> = {
  MAFIA10: { type: "percent", value: 10 },
  MAFIA20: { type: "percent", value: 20 },
  FREESHIP: { type: "flat", value: 0 },
};

// >>> EDIT: default site copy (banner, subtitles, footer text).
// The owner panel overrides these; these are the fallbacks.
export const DEFAULT_SETTINGS: SiteSettings = {
  logo: null,
  favicon: null,
  brandName: BRAND.fullName,
  tagline: BRAND.tagline,
  runwayCue: "Click a look to open it",
  bannerText:
    "Free shipping in Ghana over GH\u20B51,500 \u00B7 Use code MAFIA10 for 10% off",
  bannerEnabled: true,
  collectionSubtitle: "Limited runs. Once they're gone, they're gone.",
  journalSubtitle: "Drops, lookbooks and notes from the house.",
  footerBlurb:
    "Built in Accra. Worn worldwide. Small runs, heavy fabrics, no restocks.",
  newsletterNote: "Join the waitlist for early access to every drop.",
  imageAdjust: {},
  hero: DEFAULT_HERO,
  heroDraft: null,
  carousel: DEFAULT_CAROUSEL,
  carouselDraft: null,
  entrance: DEFAULT_ENTRANCE,
  entranceDraft: null,
};

// >>> EDIT: tax rate — 0.18 means 18%.
export const TAX_RATE = 0.18;
// >>> EDIT: flat shipping fee in GH cedis.
export const SHIPPING_FLAT = 60;
// >>> EDIT: spend above this and shipping is free.
export const FREE_SHIPPING_THRESHOLD = 1500;

interface StoreState {
  theme: Theme;
  toggleTheme: () => void;

  /* ---- where the shared data stands ----
     "loading" until the first fetch settles. The UI can show the packaged
     catalogue meanwhile rather than an empty shop. */
  remoteStatus: "idle" | "loading" | "ready" | "offline";
  remoteError: string | null;

  /* ---- whether the owner's last edit actually reached the database ----
     An edit changes the screen immediately and is written a moment later.
     When that write is refused the screen still shows the change, so
     without this the owner is looking at something the shop never
     received — which is exactly how an evening of work gets lost. */
  saveState: "idle" | "saving" | "saved" | "error";
  saveError: string | null;
  /** Pull catalogue, carousel and settings from the database. */
  loadRemote: () => Promise<void>;

  /* ---- catalog (owner-editable) ---- */
  catalog: Product[];
  addProduct: (product: Product) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  /**
   * Save everything the detail page owns — copy, images, sizes and
   * recommendations — and reflect it locally.
   *
   * One action rather than four so the admin panel cannot save half a page,
   * and so the storefront and the preview are never looking at different
   * versions of the same product.
   */
  saveProductPage: (product: Product) => Promise<void>;
  removeProduct: (id: string) => void;
  resetCatalog: () => void;

  /* ---- carousel ---- */
  slides: Slide[];
  addSlide: (slide: Slide) => void;
  updateSlide: (id: string, patch: Partial<Slide>) => void;
  removeSlide: (id: string) => void;
  moveSlide: (id: string, direction: -1 | 1) => void;
  resetSlides: () => void;
  /** Add slides for any catalog product that has none. */
  syncSlidesWithCatalog: () => number;
  /** Write the whole carousel back. Slides are edited as an ordered list,
      so they are replaced wholesale rather than diffed. */
  persistSlides: () => Promise<void>;
  /** Write the settings row back. */
  persistSettings: () => Promise<void>;

  /* ---- backup / restore ---- */
  /**
   * Restores a backup into the database, then reloads from it. Rejects if the
   * write fails, so the panel can say so rather than showing a local copy of
   * data the shop never received.
   */
  restoreBackup: (payload: {
    catalog: Product[];
    slides: Slide[];
    settings: SiteSettings;
  }) => Promise<{ updated: number; inserted: number }>;

  /* ---- site copy & assets ---- */
  settings: SiteSettings;
  updateSettings: (patch: Partial<SiteSettings>) => void;
  /** Set (or clear, with null) the size/position tweak for one image. */
  setImageAdjust: (path: string, adjust: ImageAdjust | null) => void;
  resetSettings: () => void;

  /* ---- hero (draft / publish) ---- */
  /** Edit the unpublished working copy. Visitors keep seeing the live hero. */
  updateHeroDraft: (patch: Partial<HeroSettings>) => void;
  /** Copy the draft over the live hero. */
  publishHero: () => void;
  /** Throw the draft away and go back to what is live. */
  discardHeroDraft: () => void;
  /** Start a fresh draft from the packaged defaults. */
  resetHero: () => void;

  /* ---- the entrance ----
     The same four actions as the hero, on its own draft. Editing the
     entrance can never publish a half-finished home page, and the owner
     learns one set of controls rather than two. */
  updateEntranceDraft: (patch: Partial<EntranceSettings>) => void;
  publishEntrance: () => void;
  discardEntranceDraft: () => void;
  resetEntrance: () => void;

  /* ---- carousel settings (draft / apply) ---- */
  /** Edit the unapplied working copy. The live carousel is untouched. */
  updateCarouselDraft: (patch: Partial<CarouselSettings>) => void;
  /** Copy the draft over the live settings. */
  applyCarousel: () => void;
  /** Throw the draft away and go back to what is live. */
  discardCarouselDraft: () => void;
  /** Start a fresh draft from the packaged defaults. */
  resetCarousel: () => void;

  /* ---- cart ---- */
  cart: CartLine[];
  addToCart: (
    product: Product,
    size: string,
    colour: string,
    quantity: number
  ) => void;
  removeFromCart: (lineId: string) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  clearCart: () => void;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;

  recentlyViewed: string[];
  markViewed: (productId: string) => void;

  promo: string | null;
  promoError: string | null;
  applyPromo: (code: string) => void;
  clearPromo: () => void;

  lastAdded: CartLine | null;
  drawerOpen: boolean;
  openDrawer: (line: CartLine) => void;
  closeDrawer: () => void;

  buyNowLine: CartLine | null;
  setBuyNow: (line: CartLine | null) => void;

  /* ---- orders ---- */
  orders: Order[];
  addOrder: (order: Order) => Promise<void>;
  /** The signed-in customer's own orders. A guest gets none: RLS says so. */
  loadMyOrders: () => Promise<void>;
  lastOrder: Order | null;

  /* ---- session ----
     Accounts themselves are gone from here: Supabase Auth holds the
     credentials, and this keeps only who is currently signed in. */
  session: SessionUser | null;
  /** Adopt whatever session Supabase already has, on boot and on change. */
  setSession: (session: SessionUser | null) => void;
  refreshSession: () => Promise<void>;
  signUp: (
    name: string,
    email: string,
    password: string
  ) => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<string | null>;
  ownerSignIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

/** The subset of state written to localStorage. */
type PersistedSlice = Pick<
  StoreState,
  | "theme"
  | "catalog"
  | "slides"
  | "settings"
  | "cart"
  | "wishlist"
  | "recentlyViewed"
  | "promo"
  | "orders"
  | "lastOrder"
  | "session"
>;

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      /* ---------- shared data ---------- */
      remoteStatus: "idle",
      remoteError: null,
      saveState: "idle",
      saveError: null,
      loadRemote: async () => {
        if (!supabaseConfigured) {
          set({ remoteStatus: "offline", remoteError: null });
          return;
        }
        set({ remoteStatus: "loading", remoteError: null });
        try {
          /* One round of requests rather than three waterfalls. */
          const [catalog, slides, settings] = await Promise.all([
            fetchCatalog(),
            fetchSlides(),
            fetchSettings(),
          ]);
          set((s) => ({
            // An empty table means a genuinely empty shop, not a failure —
            // but do not wipe a catalogue the owner can still see if the
            // database simply has not been seeded.
            catalog: catalog.length ? catalog : s.catalog,
            slides: slides.length ? slides : s.slides,
            settings: { ...s.settings, ...settings },
            remoteStatus: "ready",
            remoteError: null,
          }));
        } catch (err) {
          /* The shop stays open on the packaged catalogue. A visitor should
             see the clothes even when the database is unreachable. */
          set({
            remoteStatus: "offline",
            remoteError:
              err instanceof Error ? err.message : "Could not reach the shop.",
          });
        }
      },

      theme: "light",
      toggleTheme: () =>
        set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),

      /* ---------- catalog ---------- */
      catalog: SEED_PRODUCTS,
      /* Writes reach Postgres first and update the screen from what came
         back, so the id, slug and anything the database normalised are the
         real ones rather than a guess made here. Without a database the
         edit stays local, which is what the packaged demo does. */
      addProduct: async (product) => {
        if (!supabaseConfigured) {
          set((s) => ({
            catalog: [product, ...s.catalog],
            slides: [...s.slides, slideForProduct(product)],
          }));
          return;
        }
        const saved = await apiInsertProduct(product);
        set((s) => ({
          catalog: [saved, ...s.catalog],
          // New stock appears in the carousel automatically.
          slides: [...s.slides, slideForProduct(saved)],
        }));
        await get().persistSlides();
      },
      updateProduct: async (id, patch) => {
        /* Applied locally at once so the panel stays responsive, then sent.
           A rejected write refetches rather than leaving the screen showing
           something the database never accepted. */
        set((s) => ({
          catalog: s.catalog.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        }));
        if (!supabaseConfigured) return;
        try {
          await apiUpdateProduct(id, patch);
        } catch (err) {
          await get().loadRemote();
          throw err;
        }
      },
      saveProductPage: async (product) => {
        set((s) => ({
          catalog: s.catalog.map((p) => (p.id === product.id ? product : p)),
        }));
        if (!supabaseConfigured) return;
        try {
          await apiSaveProductPage(product);
        } catch (err) {
          /* Put the screen back to what the shop actually holds rather than
             leaving the owner editing a version that was refused. */
          await get().loadRemote();
          throw err;
        }
      },

      removeProduct: async (id) => {
        /* The database first: if it refuses, nothing should disappear from
           the screen as though it had worked. */
        if (supabaseConfigured) await apiDeleteProduct(id);
        set((s) => ({
          catalog: s.catalog.filter((p) => p.id !== id),
          // drop any dangling references so the cart/wishlist stay coherent
          cart: s.cart.filter((l) => l.productId !== id),
          wishlist: s.wishlist.filter((w) => w !== id),
          recentlyViewed: s.recentlyViewed.filter((r) => r !== id),
          // A slide that only mirrored this product goes with it; one the
          // owner customised is kept and simply unlinked, so their work
          // is never destroyed by a delete elsewhere.
          slides: s.slides
            .filter((sl) => !(sl.productId === id && isPlainSlide(sl)))
            .map((sl) => (sl.productId === id ? { ...sl, productId: null } : sl)),
        }));
        if (supabaseConfigured) await get().persistSlides();
      },
      resetCatalog: () => set({ catalog: SEED_PRODUCTS }),

      /* ---------- carousel ---------- */
      slides: seedSlides(),
      addSlide: (slide) => {
        set((s) => ({ slides: [...s.slides, slide] }));
        debounceWrite("slides", () => get().persistSlides());
      },
      updateSlide: (id, patch) => {
        set((s) => ({
          slides: s.slides.map((sl) => (sl.id === id ? { ...sl, ...patch } : sl)),
        }));
        debounceWrite("slides", () => get().persistSlides());
      },
      removeSlide: (id) => {
        set((s) => ({ slides: s.slides.filter((sl) => sl.id !== id) }));
        debounceWrite("slides", () => get().persistSlides());
      },
      moveSlide: (id, direction) =>
        set((s) => {
          const slides = [...s.slides];
          const i = slides.findIndex((sl) => sl.id === id);
          const j = i + direction;
          if (i < 0 || j < 0 || j >= slides.length) return {};
          [slides[i], slides[j]] = [slides[j], slides[i]];
          debounceWrite("slides", () => get().persistSlides());
          return { slides };
        }),
      resetSlides: () => {
        set({ slides: seedSlides() });
        debounceWrite("slides", () => get().persistSlides());
      },

      /* ---- guard on both writers ----
         Until `loadRemote` has finished, the store still holds the packaged
         seed data it starts up with. Writing that to the database replaces
         the real shop with the demo one: `replaceSlides` deletes every row
         before inserting, and the seed slides carry local ids rather than
         database ones, so they land with no product, no headline and no
         media — the blank "Untitled slide" cards. A write can only be
         trusted once what is in memory came from the database. */
      persistSlides: async () => {
        if (!supabaseConfigured) return;
        if (get().remoteStatus !== "ready") {
          throw new Error(
            "The shop has not finished loading yet — reload the page and try again."
          );
        }
        await apiReplaceSlides(get().slides);
      },

      persistSettings: async () => {
        if (!supabaseConfigured) return;
        if (get().remoteStatus !== "ready") {
          throw new Error(
            "The shop has not finished loading yet — reload the page and try again."
          );
        }
        await apiSaveSettings(get().settings);
      },
      syncSlidesWithCatalog: () => {
        const { catalog, slides } = get();
        const linked = new Set(slides.map((s) => s.productId).filter(Boolean));
        const missing = catalog.filter((p) => !linked.has(p.id));
        if (missing.length === 0) return 0;
        set({ slides: [...slides, ...missing.map(slideForProduct)] });
        debounceWrite("slides", () => get().persistSlides());
        return missing.length;
      },

      /* ---------- backup / restore ---------- */
      restoreBackup: async (payload) => {
        const settings: SiteSettings = {
          ...DEFAULT_SETTINGS,
          ...payload.settings,
          hero: { ...DEFAULT_HERO, ...(payload.settings?.hero ?? {}) },
          heroDraft: payload.settings?.heroDraft ?? null,
          carousel: safeCarousel({
            ...DEFAULT_CAROUSEL,
            ...(payload.settings?.carousel ?? {}),
          }),
          // A restored backup is applied, not left pending.
          carouselDraft: null,
        };

        const result = await restoreToDatabase({
          catalog: payload.catalog,
          slides: payload.slides,
          settings,
        });

        // A restored catalog invalidates anything referencing old products.
        set({ cart: [], wishlist: [], recentlyViewed: [], lastOrder: null });
        // Read it back rather than trusting the file: what the shop shows
        // should be what the database actually accepted.
        await get().loadRemote();
        return result;
      },

      /* ---------- site copy & assets ---------- */
      settings: DEFAULT_SETTINGS,
      updateSettings: (patch) => {
        set((s) => ({ settings: { ...s.settings, ...patch } }));
        debounceWrite("settings", () => get().persistSettings());
      },
      setImageAdjust: (path, adjust) =>
        set((s) => {
          const next = { ...(s.settings.imageAdjust ?? {}) };
          if (adjust === null) delete next[path];
          else next[path] = adjust;
          return { settings: { ...s.settings, imageAdjust: next } };
        }),
      resetSettings: () => set({ settings: DEFAULT_SETTINGS }),

      /* ---------- hero ---------- */
      /* The draft starts as a copy of what is live, so opening the editor
         and changing one field never blanks the other twelve. */
      updateHeroDraft: (patch) => {
        set((s) => ({
          settings: {
            ...s.settings,
            heroDraft: { ...(s.settings.heroDraft ?? s.settings.hero), ...patch },
          },
        }));
        // A draft is saved like anything else. It used to live only in
        // memory, so a reload threw away everything not yet published.
        debounceWrite("settings", () => get().persistSettings());
      },
      publishHero: () => {
        set((s) => ({
          settings: {
            ...s.settings,
            hero: s.settings.heroDraft ?? s.settings.hero,
            heroDraft: null,
          },
        }));
        /* Publishing is the deliberate act, so it goes straight away rather
           than waiting out a debounce the owner cannot see — and it reports
           back, because a publish that the database refused is the single
           worst thing to let pass in silence. */
        writeNow("settings", () => get().persistSettings());
      },
      discardHeroDraft: () => {
        set((s) => ({ settings: { ...s.settings, heroDraft: null } }));
        debounceWrite("settings", () => get().persistSettings());
      },
      resetHero: () => {
        set((s) => ({ settings: { ...s.settings, heroDraft: DEFAULT_HERO } }));
        debounceWrite("settings", () => get().persistSettings());
      },

      updateEntranceDraft: (patch) => {
        set((s) => ({
          settings: {
            ...s.settings,
            entranceDraft: {
              ...(s.settings.entranceDraft ?? s.settings.entrance),
              ...patch,
            },
          },
        }));
        debounceWrite("settings", () => get().persistSettings());
      },
      publishEntrance: () => {
        set((s) => ({
          settings: {
            ...s.settings,
            entrance: s.settings.entranceDraft ?? s.settings.entrance,
            entranceDraft: null,
          },
        }));
        writeNow("settings", () => get().persistSettings());
      },
      discardEntranceDraft: () => {
        set((s) => ({ settings: { ...s.settings, entranceDraft: null } }));
        debounceWrite("settings", () => get().persistSettings());
      },
      resetEntrance: () => {
        set((s) => ({
          settings: { ...s.settings, entranceDraft: DEFAULT_ENTRANCE },
        }));
        debounceWrite("settings", () => get().persistSettings());
      },

      /* ---------- carousel settings ----------
         Same draft/apply shape as the hero: the owner tunes a copy and
         previews it, and visitors see nothing until Apply. Values are
         clamped on write as well as on read, so a bad number never enters
         the store and cannot reach the DOM through some other path later. */
      updateCarouselDraft: (patch) => {
        set((s) => ({
          settings: {
            ...s.settings,
            carouselDraft: safeCarousel({
              ...(s.settings.carouselDraft ?? s.settings.carousel),
              ...patch,
            }),
          },
        }));
        debounceWrite("settings", () => get().persistSettings());
      },
      applyCarousel: () => {
        set((s) => ({
          settings: {
            ...s.settings,
            carousel: s.settings.carouselDraft ?? s.settings.carousel,
            carouselDraft: null,
          },
        }));
        writeNow("settings", () => get().persistSettings());
      },
      discardCarouselDraft: () => {
        set((s) => ({ settings: { ...s.settings, carouselDraft: null } }));
        debounceWrite("settings", () => get().persistSettings());
      },
      resetCarousel: () => {
        set((s) => ({
          settings: { ...s.settings, carouselDraft: DEFAULT_CAROUSEL },
        }));
        debounceWrite("settings", () => get().persistSettings());
      },

      /* ---------- cart ---------- */
      cart: [],
      addToCart: (product, size, colour, quantity) => {
        const lineId = `${product.id}::${size}::${colour}`;
        const cart = [...get().cart];
        const existing = cart.find((l) => l.id === lineId);
        let line: CartLine;
        if (existing) {
          existing.quantity = Math.min(existing.quantity + quantity, 99);
          line = existing;
        } else {
          line = {
            id: lineId,
            productId: product.id,
            name: product.name,
            price: product.price,
            // Resolved now so the line keeps its picture even if the product
            // is edited or removed later.
            img: primaryImage(product),
            size,
            colour,
            quantity,
            slug: product.slug,
          };
          cart.push(line);
        }
        set({ cart, lastAdded: { ...line, quantity }, drawerOpen: true });
      },
      removeFromCart: (lineId) =>
        set((s) => ({ cart: s.cart.filter((l) => l.id !== lineId) })),
      setQuantity: (lineId, quantity) =>
        set((s) => ({
          cart:
            quantity <= 0
              ? s.cart.filter((l) => l.id !== lineId)
              : s.cart.map((l) =>
                  l.id === lineId ? { ...l, quantity: Math.min(quantity, 99) } : l
                ),
        })),
      clearCart: () => set({ cart: [], promo: null }),

      wishlist: [],
      toggleWishlist: (productId) =>
        set((s) => ({
          wishlist: s.wishlist.includes(productId)
            ? s.wishlist.filter((id) => id !== productId)
            : [...s.wishlist, productId],
        })),

      recentlyViewed: [],
      markViewed: (productId) =>
        set((s) => ({
          recentlyViewed: [
            productId,
            ...s.recentlyViewed.filter((id) => id !== productId),
          ].slice(0, 6),
        })),

      promo: null,
      promoError: null,
      applyPromo: (code) => {
        const key = code.trim().toUpperCase();
        if (PROMO_CODES[key]) set({ promo: key, promoError: null });
        else set({ promo: null, promoError: "Invalid code" });
      },
      clearPromo: () => set({ promo: null, promoError: null }),

      lastAdded: null,
      drawerOpen: false,
      openDrawer: (line) => set({ lastAdded: line, drawerOpen: true }),
      closeDrawer: () => set({ drawerOpen: false }),

      buyNowLine: null,
      setBuyNow: (line) => set({ buyNowLine: line }),

      /* ---------- orders ---------- */
      orders: [],
      lastOrder: null,
      loadMyOrders: async () => {
        if (!supabaseConfigured || !get().session) {
          set({ orders: [] });
          return;
        }
        try {
          set({ orders: await fetchMyOrders() });
        } catch {
          set({ orders: [] });
        }
      },

      addOrder: async (order) => {
        /* Recorded server-side first. Until this succeeded, a completed
           checkout existed only in the shopper's own browser and the shop
           had no idea a sale had happened. */
        if (supabaseConfigured) await apiPlaceOrder(order);
        set((s) => {
          // decrement stock so the owner's inventory reflects what sold
          const catalog = s.catalog.map((p) => {
            const sold = order.items
              .filter((l) => l.productId === p.id)
              .reduce((n, l) => n + l.quantity, 0);
            return sold ? { ...p, stock: Math.max(p.stock - sold, 0) } : p;
          });
          return { orders: [order, ...s.orders], lastOrder: order, catalog };
        });
        /* Stock was decremented locally for the confirmation screen; the
           real figure comes back from the database. */
        if (supabaseConfigured) void get().loadRemote();
      },

      /* ---------- session ---------- */
      session: null,

      setSession: (session) => set({ session }),

      refreshSession: async () => {
        if (!supabaseConfigured) return;
        try {
          set({ session: await auth.currentSession() });
        } catch {
          set({ session: null });
        }
      },

      /* These no longer hash anything or compare a passcode. The password
         goes straight to Supabase Auth and never touches this code. */
      signUp: async (name, email, password) => {
        const problem = await auth.signUp(name, email, password);
        if (problem) return problem;
        await get().refreshSession();
        return null;
      },

      signIn: async (email, password) => {
        const problem = await auth.signIn(email, password);
        if (problem) return problem;
        await get().refreshSession();
        return null;
      },

      /* Owner access is a row in `admins`, checked by the database. Signing
         in with an account that lacks it leaves you a customer — there is no
         separate owner credential to leak any more. */
      ownerSignIn: async (email, password) => {
        const problem = await auth.ownerSignIn(email, password);
        if (problem) return problem;
        await get().refreshSession();
        return null;
      },

      signOut: async () => {
        await auth.signOut();
        set({ session: null });
      },
    }),
    {
      // >>> EDIT: bump `version` whenever you change the shape of saved data,
      // otherwise returning visitors load old data and things break.
      name: "mafia-worldwide",
      // A refused write is reported rather than thrown away silently.
      storage: createJSONStorage(() => safeStorage),
      version: 14,
      /* Only what belongs to this device.
         The catalogue, carousel, settings, orders and accounts now live in
         Postgres, so keeping copies here would mean two sources of truth and
         a stale one winning on reload. What stays is genuinely per-device: a
         guest's cart has no account to hang from, and a theme preference is
         about this screen, not this person. */
      partialize: (s) => ({
        theme: s.theme,
        cart: s.cart,
        wishlist: s.wishlist,
        recentlyViewed: s.recentlyViewed,
        promo: s.promo,
      }),
      migrate: (persisted, version) => {
        const old = (persisted ?? {}) as Partial<PersistedSlice>;

        // v4 -> v5: colourways gained per-colour product photos, so the stored
        // catalog is stale. Reseed ONLY the catalog and keep everything the
        // owner has built — slides (with their uploaded media), branding,
        // orders and accounts all survive.
        // v5 -> v6: colourway photos moved from a single `img` to an
        // `images` array so front and back can both be shown. Same targeted
        // approach — only the catalog is stale.
        // v6 -> v7: product photos became transparent .webp cutouts, so the
        // stored .jpg paths are dead. Catalog-only reseed again.
        // v7 -> v8: settings gained imageAdjust. Merging DEFAULT_SETTINGS in
        // restoreBackup/migrate covers it, but the catalog also moved to
        // square-canvas photos, so reseed it once more.
        // v13 -> v14: the home runway no longer borrows the carousel's item
        // size. It draws on a fixed 1440x900 stage, so a figure that suits a
        // card in a row leaves its looks far too small. It gets its own pair
        // of settings, seeded with the size the runway has always used.
        if (version === 13) {
          return {
            ...old,
            settings: {
              ...DEFAULT_SETTINGS,
              ...(old.settings ?? {}),
              carousel: safeCarousel({
                ...DEFAULT_CAROUSEL,
                ...(old.settings?.carousel ?? {}),
                runwayItemWidth: DEFAULT_CAROUSEL.runwayItemWidth,
                runwayItemHeight: DEFAULT_CAROUSEL.runwayItemHeight,
              }),
              carouselDraft: null,
            },
          } as PersistedSlice;
        }

        // v12 -> v13: the carousel sized items as a share of the container,
        // so the owner's Item width setting had no effect and items grew to
        // fill whatever space was going. The sizing model is now real, and
        // any stored sizes were tuned against the broken one — so those
        // fields are reseeded while every movement and navigation preference
        // the owner chose is kept exactly as it was.
        if (version === 12) {
          const stored = old.settings?.carousel;
          return {
            ...old,
            settings: {
              ...DEFAULT_SETTINGS,
              ...(old.settings ?? {}),
              carousel: safeCarousel({
                ...(stored ?? DEFAULT_CAROUSEL),
                itemWidth: DEFAULT_CAROUSEL.itemWidth,
                itemHeight: DEFAULT_CAROUSEL.itemHeight,
                maxItemWidth: DEFAULT_CAROUSEL.maxItemWidth,
                gap: DEFAULT_CAROUSEL.gap,
                aspectRatio: DEFAULT_CAROUSEL.aspectRatio,
                visibleDesktop: DEFAULT_CAROUSEL.visibleDesktop,
                visibleTablet: DEFAULT_CAROUSEL.visibleTablet,
                visibleMobile: DEFAULT_CAROUSEL.visibleMobile,
              }),
              // A draft tuned against the old model is meaningless now.
              carouselDraft: null,
            },
          } as PersistedSlice;
        }

        // v11 -> v12: carousel settings gained a draft, so the owner can
        // preview changes before visitors see them. Nothing stored is stale;
        // the new field simply starts empty.
        if (version === 11) {
          return {
            ...old,
            settings: {
              ...DEFAULT_SETTINGS,
              ...(old.settings ?? {}),
              carouselDraft: old.settings?.carouselDraft ?? null,
            },
          } as PersistedSlice;
        }

        // v10 -> v11: the hero and the carousel settings arrived, and slides
        // gained `richMedia` for video / animation / 3D. Nothing stored is
        // stale — the new fields simply did not exist yet — so this merges
        // defaults underneath and keeps every product, slide, order and
        // account exactly as the owner left them.
        if (version === 10) {
          return {
            ...old,
            settings: {
              ...DEFAULT_SETTINGS,
              ...(old.settings ?? {}),
              hero: { ...DEFAULT_HERO, ...(old.settings?.hero ?? {}) },
              heroDraft: old.settings?.heroDraft ?? null,
              carousel: safeCarousel({
                ...DEFAULT_CAROUSEL,
                ...(old.settings?.carousel ?? {}),
              }),
              carouselDraft: old.settings?.carouselDraft ?? null,
            },
          } as PersistedSlice;
        }

        if (version >= 4 && version <= 9) {
          return {
            ...old,
            catalog: SEED_PRODUCTS,
            // Merge over defaults so settings added since the stored version
            // exist rather than being undefined.
            settings: {
              ...DEFAULT_SETTINGS,
              ...(old.settings ?? {}),
              hero: { ...DEFAULT_HERO, ...(old.settings?.hero ?? {}) },
              heroDraft: old.settings?.heroDraft ?? null,
              carousel: safeCarousel({
                ...DEFAULT_CAROUSEL,
                ...(old.settings?.carousel ?? {}),
              }),
            },
            // Slides that merely echoed their product now inherit instead,
            // so future product edits flow through to the carousel.
            slides: (old.slides ?? []).map((sl) => {
              const p = SEED_PRODUCTS.find((x) => x.id === sl.productId);
              if (!p) return sl;
              return {
                ...sl,
                headline: sl.headline === p.name ? null : sl.headline,
                description: sl.description === p.desc ? null : sl.description,
                ctaHref:
                  sl.ctaHref === `/product/${p.slug}` ? null : sl.ctaHref,
              };
            }),
            cart: [],
            wishlist: [],
            recentlyViewed: [],
          } as PersistedSlice;
        }

        // v1 predates the catalog, accounts and order history. v2 predates
        // colourways, so its cart lines and catalog are both stale — reseed the
        // catalog and drop the cart rather than half-restoring.
        if (version < 4) {
          return {
            ...old,
            catalog: SEED_PRODUCTS,
            slides: seedSlides(),
            settings: DEFAULT_SETTINGS,
            cart: [],
            wishlist: [],
            recentlyViewed: [],
            orders: old.orders ?? [],
            session: old.session ?? null,
            lastOrder: null,
          } as PersistedSlice;
        }
        return old as PersistedSlice;
      },
    }
  )
);

/* ---------- derived selectors ---------- */

export const cartCount = (cart: CartLine[]) =>
  cart.reduce((n, l) => n + l.quantity, 0);

export const cartSubtotal = (cart: CartLine[]) =>
  cart.reduce((n, l) => n + l.price * l.quantity, 0);

export function computeTotals(lines: CartLine[], promo: string | null) {
  const subtotal = cartSubtotal(lines);
  let discount = 0;
  let freeShip = false;
  if (promo && PROMO_CODES[promo]) {
    const rule = PROMO_CODES[promo];
    if (rule.type === "percent") discount = (subtotal * rule.value) / 100;
    else freeShip = true;
  }
  const shipping =
    subtotal === 0 || freeShip || subtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : SHIPPING_FLAT;
  const taxable = Math.max(subtotal - discount, 0);
  const tax = taxable * TAX_RATE;
  return {
    subtotal,
    discount,
    shipping,
    tax,
    total: taxable + tax + shipping,
  };
}

/* Wired up now that the store exists. `__idle` is the signal that a "Saved"
   has been shown long enough and the indicator should go quiet. */
reportSave = (state, message) => {
  if (state === "saved" && message === "__idle") {
    // Only clear a "Saved". A write that failed since then must stay up.
    if (useStore.getState().saveState === "saved")
      useStore.setState({ saveState: "idle", saveError: null });
    return;
  }
  useStore.setState({
    saveState: state,
    saveError: state === "error" ? message ?? null : null,
  });
};

export function formatPrice(amount: number) {
  return (
    "GH₵ " +
    amount.toLocaleString("en-GH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}
