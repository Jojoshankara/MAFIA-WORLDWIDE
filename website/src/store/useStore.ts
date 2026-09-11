import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  Account,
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
import { DEFAULT_CAROUSEL, DEFAULT_HERO, safeCarousel } from "../config/hero";
import { sha256 } from "../lib/hash";
import { safeStorage } from "../lib/safeStorage";
import { supabaseConfigured } from "../lib/supabase";
import { fetchCatalog, fetchSettings, fetchSlides } from "../lib/catalogApi";
import {
  OWNER_EMAIL,
  OWNER_NAME,
  OWNER_PASSCODE,
} from "../config/admin";

export type Theme = "light" | "dark";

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
  /** Pull catalogue, carousel and settings from the database. */
  loadRemote: () => Promise<void>;

  /* ---- catalog (owner-editable) ---- */
  catalog: Product[];
  addProduct: (product: Product) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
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

  /* ---- backup / restore ---- */
  restoreBackup: (payload: {
    catalog: Product[];
    slides: Slide[];
    settings: SiteSettings;
    orders: Order[];
    accounts?: Account[];
  }) => void;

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
  addOrder: (order: Order) => void;
  lastOrder: Order | null;

  /* ---- accounts & session ---- */
  accounts: Account[];
  session: SessionUser | null;
  signUp: (
    name: string,
    email: string,
    password: string
  ) => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<string | null>;
  ownerSignIn: (email: string, passcode: string) => string | null;
  signOut: () => void;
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
  | "accounts"
  | "session"
>;

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      /* ---------- shared data ---------- */
      remoteStatus: "idle",
      remoteError: null,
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
      addProduct: (product) =>
        set((s) => ({
          catalog: [product, ...s.catalog],
          // New stock appears in the carousel automatically.
          slides: [...s.slides, slideForProduct(product)],
        })),
      updateProduct: (id, patch) =>
        set((s) => ({
          catalog: s.catalog.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        })),
      removeProduct: (id) =>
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
        })),
      resetCatalog: () => set({ catalog: SEED_PRODUCTS }),

      /* ---------- carousel ---------- */
      slides: seedSlides(),
      addSlide: (slide) => set((s) => ({ slides: [...s.slides, slide] })),
      updateSlide: (id, patch) =>
        set((s) => ({
          slides: s.slides.map((sl) => (sl.id === id ? { ...sl, ...patch } : sl)),
        })),
      removeSlide: (id) =>
        set((s) => ({ slides: s.slides.filter((sl) => sl.id !== id) })),
      moveSlide: (id, direction) =>
        set((s) => {
          const slides = [...s.slides];
          const i = slides.findIndex((sl) => sl.id === id);
          const j = i + direction;
          if (i < 0 || j < 0 || j >= slides.length) return {};
          [slides[i], slides[j]] = [slides[j], slides[i]];
          return { slides };
        }),
      resetSlides: () => set({ slides: seedSlides() }),
      syncSlidesWithCatalog: () => {
        const { catalog, slides } = get();
        const linked = new Set(slides.map((s) => s.productId).filter(Boolean));
        const missing = catalog.filter((p) => !linked.has(p.id));
        if (missing.length === 0) return 0;
        set({ slides: [...slides, ...missing.map(slideForProduct)] });
        return missing.length;
      },

      /* ---------- backup / restore ---------- */
      restoreBackup: (payload) =>
        set((s) => ({
          catalog: payload.catalog,
          slides: payload.slides,
          // Merge over defaults so a backup made before a new setting existed
          // does not leave that setting undefined.
          settings: {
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
          },
          orders: payload.orders,
          accounts: payload.accounts ?? s.accounts,
          // A restored catalog invalidates anything referencing old products.
          cart: [],
          wishlist: [],
          recentlyViewed: [],
          lastOrder: null,
        })),

      /* ---------- site copy & assets ---------- */
      settings: DEFAULT_SETTINGS,
      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),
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
      updateHeroDraft: (patch) =>
        set((s) => ({
          settings: {
            ...s.settings,
            heroDraft: { ...(s.settings.heroDraft ?? s.settings.hero), ...patch },
          },
        })),
      publishHero: () =>
        set((s) => ({
          settings: {
            ...s.settings,
            hero: s.settings.heroDraft ?? s.settings.hero,
            heroDraft: null,
          },
        })),
      discardHeroDraft: () =>
        set((s) => ({ settings: { ...s.settings, heroDraft: null } })),
      resetHero: () =>
        set((s) => ({ settings: { ...s.settings, heroDraft: DEFAULT_HERO } })),

      /* ---------- carousel settings ----------
         Same draft/apply shape as the hero: the owner tunes a copy and
         previews it, and visitors see nothing until Apply. Values are
         clamped on write as well as on read, so a bad number never enters
         the store and cannot reach the DOM through some other path later. */
      updateCarouselDraft: (patch) =>
        set((s) => ({
          settings: {
            ...s.settings,
            carouselDraft: safeCarousel({
              ...(s.settings.carouselDraft ?? s.settings.carousel),
              ...patch,
            }),
          },
        })),
      applyCarousel: () =>
        set((s) => ({
          settings: {
            ...s.settings,
            carousel: s.settings.carouselDraft ?? s.settings.carousel,
            carouselDraft: null,
          },
        })),
      discardCarouselDraft: () =>
        set((s) => ({ settings: { ...s.settings, carouselDraft: null } })),
      resetCarousel: () =>
        set((s) => ({
          settings: { ...s.settings, carouselDraft: DEFAULT_CAROUSEL },
        })),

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
      addOrder: (order) =>
        set((s) => {
          // decrement stock so the owner's inventory reflects what sold
          const catalog = s.catalog.map((p) => {
            const sold = order.items
              .filter((l) => l.productId === p.id)
              .reduce((n, l) => n + l.quantity, 0);
            return sold ? { ...p, stock: Math.max(p.stock - sold, 0) } : p;
          });
          return { orders: [order, ...s.orders], lastOrder: order, catalog };
        }),

      /* ---------- accounts & session ---------- */
      accounts: [],
      session: null,

      signUp: async (name, email, password) => {
        const clean = email.trim().toLowerCase();
        if (!name.trim()) return "Enter your name";
        if (!/^\S+@\S+\.\S+$/.test(clean)) return "Enter a valid email address";
        if (password.length < 8) return "Password must be at least 8 characters";
        if (clean === OWNER_EMAIL.toLowerCase())
          return "That address is reserved";
        if (get().accounts.some((a) => a.email === clean))
          return "An account with that email already exists";

        const account: Account = {
          name: name.trim(),
          email: clean,
          passwordHash: await sha256(password),
          createdAt: new Date().toISOString(),
        };
        set((s) => ({
          accounts: [...s.accounts, account],
          session: { name: account.name, email: account.email, role: "customer" },
        }));
        return null;
      },

      signIn: async (email, password) => {
        const clean = email.trim().toLowerCase();
        const account = get().accounts.find((a) => a.email === clean);
        const hash = await sha256(password);
        if (!account || account.passwordHash !== hash)
          return "Email or password is incorrect";
        set({
          session: { name: account.name, email: account.email, role: "customer" },
        });
        return null;
      },

      ownerSignIn: (email, passcode) => {
        if (
          email.trim().toLowerCase() !== OWNER_EMAIL.toLowerCase() ||
          passcode !== OWNER_PASSCODE
        )
          return "Owner email or passcode is incorrect";
        set({
          session: { name: OWNER_NAME, email: OWNER_EMAIL, role: "owner" },
        });
        return null;
      },

      signOut: () => set({ session: null }),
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
            accounts: old.accounts ?? [],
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

export function formatPrice(amount: number) {
  return (
    "GH₵ " +
    amount.toLocaleString("en-GH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}
