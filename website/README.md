# MAFIA WORLDWIDE ®

*Making Ambitions Flourish In Action*

A React storefront for Mafia Worldwide — small-batch apparel, headwear and
accessories out of Accra.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run preview  # serve the built dist/
```

## Stack

- Vite + React 19 + TypeScript
- React Router for routing
- Zustand (with `persist`) for state — everything lives in `localStorage`
- Framer Motion for page/element transitions
- The splash screen and slide carousel use **pure CSS**, no animation library

## Owner access

Route: `/admin/login`

| | |
|---|---|
| Email | `owner@mafiawrldwideclothing.com` |
| Passcode | `MAFIA-ADMIN` |

**This is not real security.** There is no server, so the passcode is compiled
into the JavaScript bundle and anyone who opens devtools can read it. It gates
the UI, nothing more. Change it in `src/config/admin.ts`, and move owner auth
to a backend session before the store handles real money or stock.

The same applies to customer accounts: passwords are SHA-256 hashed (see
`src/lib/hash.ts`) only so they are not stored as literal plaintext. They are
unsalted and sit in the visitor's own browser.

## Owner panel

Five tabs at `/admin`:

- **Inventory** — inline price / stock / category editing, two-step delete
- **Add item** — full product form with image upload and colourway picker
- **Carousel** — CRUD and reordering for runway slides, media upload, CTA links
- **Branding** — logo, favicon and eight editable site copy fields
- **Orders** — every order placed, with stock decremented automatically

## Structure

```
public/            logo, globe mark, product image(s)
src/
  components/      shared UI
    admin/         CarouselManager, BrandingEditor
  config/          brand.ts (identity, socials), admin.ts (owner access)
  data/            products.ts, journal.ts, slides.ts  ← seed content
  lib/             hash.ts
  pages/           one file per route
  store/           useStore.ts  ← single Zustand store
  styles/          global.css   ← all styling, numbered sections
  types.ts
```

## Where content lives

Seed data in `src/data/` is only the *starting* state. At runtime the live
catalog, carousel and site copy come from the store so the owner can edit them.
Read `useStore(s => s.catalog)`, not the seed files.

Persisted state is versioned (`version: 4` in `useStore.ts`). Bump it and add a
`migrate` branch whenever the shape of stored data changes, or returning
visitors will load stale state.

## Known limitations

- **No backend.** Everything — catalog, orders, accounts, uploads — is in
  `localStorage`, scoped to one browser on one device. Clearing site data wipes it.
- **Upload budget.** Media is stored as data URLs and `localStorage` allows
  roughly 5MB total. Caps are enforced (1.2MB images, 2.5MB video, 400KB brand
  assets) but a handful of videos will exhaust it. This is the point where real
  file storage is needed.
- **Product photography.** Most pieces render a generated garment silhouette in
  the correct colourway rather than a photo. Drop real images into `public/` and
  set `img` on the product to replace them.
- **Checkout is simulated.** No payment is taken and no order is transmitted.
