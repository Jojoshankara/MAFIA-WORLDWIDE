# MAFIA WORLDWIDE — Complete Build Specification

A single-document spec for rebuilding this e-commerce site exactly. Hand this
whole file to a developer or coding model. Every value that cannot be guessed
(animation keyframes, colour tokens, interpolation maths) is given literally.

---

## 0. What you are building

A fashion e-commerce storefront for **MAFIA WORLDWIDE**, a small-batch
streetwear label in Accra, Ghana. It is a front-end-only build: no server, all
state persists to `localStorage`.

The signature feature is the **runway** — instead of a product grid, the home
page shows garments walking toward the viewer along a perspective path, like a
catwalk. Hovering pauses it; clicking a look brings it forward with detail
panels. This is the hardest part to reproduce and is fully specified in §9.

Beyond that it is a complete store: catalog with colourways, cart, checkout,
customer accounts, wishlist, editorial journal, and an owner admin panel that
can edit the catalog, the carousel and the site copy live.

---

## 1. Stack

```
Vite 8 + React 19 + TypeScript
react-router-dom  v7   routing
zustand           v5   state, with the persist middleware
framer-motion     v13  page and element transitions
```

No CSS framework, no component library. All styling is one hand-written
`src/styles/global.css` organised into numbered sections.

**Constraint:** the splash screen and slide carousel must use pure CSS
keyframes/transitions — no animation library — even though framer-motion is
available for everything else.

```bash
npm create vite@latest mafia-worldwide -- --template react-ts
npm install react-router-dom zustand framer-motion
```

`package.json` name: `mafia-worldwide`. Build script is `tsc -b && vite build`,
so every file must type-check.

---

## 2. Brand identity

| | |
|---|---|
| Name | MAFIA / MAFIA WORLDWIDE |
| Stylised | `MΛFIΛ ®` (Greek capital lambda for A) |
| Acronym | **M**aking **A**mbitions **F**lourish **I**n **A**ction |
| Founded | 2023 ("MEMBER SINCE 2023" appears on product artwork) |
| Base | Accra, Ghana — "Built in Accra, worn worldwide" |
| Currency | Ghanaian cedi, formatted `GH₵ 1,234.00` |
| Domain | mafiawrldwideclothing.com |

**Socials** (all four appear in the footer):

| Platform | Handle |
|---|---|
| Instagram | @mafiawrldwideonline |
| TikTok | @mafiawrldwideonline |
| X | @mafiaclothingb |
| Snapchat | @mafiawrldwide |

**Voice:** direct, confident, unsentimental. Short declarative sentences. Talks
about fabric weight and construction in specifics (GSM numbers, yarn type).
Occasionally blunt ("Buy them together or explain yourself"). Never hypey.

### Logo

Design-only mark, no wordmark: **four elongated crystalline blades forming an
M** in a zigzag. Solid black artwork on transparent, so the existing theme
filter inverts it to white in dark mode.

`public/mafia-logo.svg` — viewBox `0 0 240 200`, **must** also carry explicit
`width="240" height="200"` attributes, otherwise Chrome computes
`naturalWidth: 0` and collapses it to nothing under `width: auto`.

```
polygon 1: 10,190  46.6,103.1  62,10   25.4,96.9
polygon 2: 62,10   101,96.8    120,190 81,103.2
polygon 3: 120,190 139,96.8    178,10  159,103.2
polygon 4: 178,10  214.6,96.9  230,190 193.4,103.1
```

Do not put a `--` sequence inside an XML comment in any SVG — it makes the file
malformed and browsers silently refuse to decode it.

A second **globe mark** (`public/mafia-globe.svg`) appears on jersey chests,
hoodie backs and cap brims: a circle with an inner ellipse and three latitude
lines, with three tapered blades forming an M through the centre.

---

## 3. Design system

### Colour tokens

Declared on `:root`, overridden by `html[data-theme="dark"]`.

| Token | Light | Dark |
|---|---|---|
| `--bg-color` | `#ffffff` | `#0a0a0a` |
| `--text-color` | `#000000` | `#ffffff` |
| `--fill-color` | `#ede6e2` | `#1a1a1a` |
| `--pill-bg` | `rgba(0,0,0,0.05)` | `rgba(255,255,255,0.1)` |
| `--pill-border` | `rgba(0,0,0,0.1)` | `rgba(255,255,255,0.2)` |
| `--btn-bg` | `#000000` | `#ffffff` |
| `--btn-text` | `#ffffff` | `#000000` |
| `--dim-opacity` | `0.7` | `0.4` |
| `--logo-filter` | `invert(0)` | `invert(1)` |
| `--logo-blend` | `multiply` | `screen` |
| `--watch-blend` | `multiply` | `normal` |
| `--hairline` | `rgba(0,0,0,0.1)` | `rgba(255,255,255,0.1)` |
| `--hairline-soft` | `rgba(0,0,0,0.05)` | `rgba(255,255,255,0.05)` |
| `--hover-wash` | `rgba(0,0,0,0.05)` | `rgba(255,255,255,0.05)` |

Theme is applied by setting `data-theme` on `document.documentElement` from a
`useEffect` watching store state.

### Type

```css
--font-sans:  "Suisse Intl", "Helvetica Neue", Helvetica, Arial, sans-serif;
--font-serif: "Instrument Serif", "Didot", "Bodoni 72", "Times New Roman", serif;
--ease-out:   cubic-bezier(0.16, 1, 0.3, 1);
```

Rules that give the site its character:

- **All UI chrome is uppercase**, 9–12px, `font-weight: 700–900`,
  `letter-spacing: 0.8–1.6px`. Labels, buttons, nav, badges, table headers.
- **All prices use the serif**, large, tight tracking (`letter-spacing: -0.5px`).
  This contrast between condensed uppercase sans and elegant serif numerals is
  the core typographic idea — do not substitute one font for both.
- Page titles: 34px, `font-weight: 900`, uppercase, `letter-spacing: -0.5px`.
- Body copy: 13px, `line-height: 1.7`, `opacity: 0.8`.

### Motion

`cubic-bezier(0.16, 1, 0.3, 1)` for essentially everything. Durations 0.2s
(hover), 0.3–0.5s (enter), 0.65s (carousel/runway transitions).

Every animation must be disabled under `@media (prefers-reduced-motion: reduce)`.

---

## 4. Data models

```ts
export type Category = "apparel" | "headwear" | "accessories" | "archive";

/** A colourway the garment is produced in. */
export interface Colourway {
  name: string;   // "Black"
  hex: string;    // garment body colour
  ink: string;    // print/graphic colour sitting on the body
}

export interface Product {
  id: string;
  slug: string;
  name: string;            // stored UPPERCASE
  brand: string;           // "MAFIA WORLDWIDE"
  desc: string;            // one line
  price: number;           // GHS, no decimals in data
  compareAt?: number;      // set => SALE badge
  img: string | null;      // null => generated silhouette
  category: Category;
  sizes: string[];
  colours: Colourway[];
  graphicText?: string;    // rendered on the silhouette chest
  silhouette?: "tee" | "crop" | "tank" | "hoodie" | "jersey"
             | "pants" | "cap" | "snapback" | "shirt";
  highlights: string[];
  details: string;
  tags: string[];          // powers search
  stock: number;
  isNew?: boolean;
}

export interface CartLine {
  id: string;              // `${productId}::${size}::${colour}`
  productId: string;
  name: string;
  price: number;
  img: string | null;
  size: string;
  colour: string;
  quantity: number;
  slug: string;
}

export interface Account {
  name: string;
  email: string;
  passwordHash: string;    // SHA-256 hex, unsalted — demo grade only
  createdAt: string;
}

export interface SessionUser {
  name: string;
  email: string;
  role: "customer" | "owner";
}

export interface OrderCustomer {
  firstName: string; lastName: string; email: string; phone: string;
  shipping: { address: string; city: string; state: string;
              postal: string; country: string; };
}

export interface Order {
  orderNumber: string;     // "TGB" + 9 digits
  userEmail?: string;
  paymentRef: string;
  paymentMethod: string;
  customer: OrderCustomer;
  items: CartLine[];
  subtotal: number; shipping: number; discount: number;
  tax: number; total: number;
  timestamp: string;
}

export interface Slide {
  id: string;
  productId: string | null;   // null => free-form slide
  media: string | null;       // data URL, overrides product swatch
  mediaType: "image" | "video";
  headline: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  visible: boolean;
}

export interface SiteSettings {
  logo: string | null;        // data URL override
  favicon: string | null;
  brandName: string;
  tagline: string;
  runwayCue: string;
  bannerText: string;
  bannerEnabled: boolean;
  collectionSubtitle: string;
  journalSubtitle: string;
  footerBlurb: string;
  newsletterNote: string;
}
```

---

## 5. Catalog — 16 products

Shared colourways (`hex` = body, `ink` = print):

```
Black        #111111 / #f5f5f5      White        #f7f7f5 / #111111
Brown        #6b4a2f / #f4ece2      Pink         #f2a0bd / #ffffff
Olive        #5f6234 / #d9b96a      Blue         #12224a / #4aa8ff
Red          #2a0d0d / #ff5a3c      Grey         #b8b8b8 / #111111
Black/Gold   #111111 / #c9a227      White/Blue   #f7f7f5 / #2f7fd4
Black/Yellow #111111 / #e8c34a
```

Sizes: apparel `XS S M L XL XXL`; crops `XS S M L XL`; headwear `ONE SIZE`;
cargos `28 30 32 34 36 38`.

| # | Name | Slug | GH₵ | Category | Colourways | Silhouette |
|---|---|---|---|---|---|---|
| 1 | FAMILY BUSINESS TRUCKER | family-business-trucker | 350 | headwear | Brown, Black | cap |
| 2 | CROWN TRUCKER | crown-trucker | 350 | headwear | Brown | cap |
| 3 | LOYALTY TRUCKER | loyalty-trucker | 350 | headwear | Pink | cap |
| 4 | MASK TEE | mask-tee | 480 | apparel | Black, White | tee |
| 5 | CROWN TEE | crown-tee | 450 | apparel | Black, White | tee |
| 6 | MEMBER SINCE 2023 TEE | member-since-2023-tee | 520 | apparel | Black, White | tee |
| 7 | GRAFFITI GRAPHIC TEE | graffiti-graphic-tee | 550 | apparel | Black/Yellow, White/Blue | tee |
| 8 | CREED CROP TEE | creed-crop-tee | 380 | apparel | White, Pink, Grey, Black/Gold | crop |
| 9 | PRAYER TANK | prayer-tank | 400 | apparel | Black, White | tank |
| 10 | FLAME JERSEY | flame-jersey | 890 | apparel | Red, Blue | jersey |
| 11 | GRAFFITI HOODIE | graffiti-hoodie | 1200 | apparel | Blue, White, Pink | hoodie |
| 12 | GRAFFITI SWEATPANTS | graffiti-sweatpants | 950 | apparel | Blue, White, Pink | pants |
| 13 | RAGLAN CROP | raglan-crop | 420 | apparel | Blue, Pink | crop |
| 14 | CROWN WORK SHIRT | crown-work-shirt | 780 | apparel | Black, Olive | shirt |
| 15 | SPORTS JERSEY 34 | sports-jersey-34 | 890 | apparel | Black | jersey |
| 16 | CROSS TEE | cross-tee | 560 | apparel | Black | tee |

Real garment slogans that must appear as `graphicText` / in copy:

- **DON'T DISCUSS THE FAMILY BUSINESS** — trucker caps, three stacked lines
- **SPOIL ME WITH LOYALTY, I CAN FINANCE MYSELF** — pink trucker, script
- **MAKING AMBITIONS FLOURISH IN ACTION** — creed crop, blackletter
- **MEMBER SINCE 2023** — ring tee back print
- **34** — jersey number, front and back

Categories shown to shoppers: `New Drops` (filters `isNew`), `Apparel`,
`Headwear`, `Accessories`, `Archive`. Plus `all`.

Every product needs `highlights` (5 bullet specs), `details` (2–3 sentences of
construction detail with GSM), and `tags` for search.

---

## 6. State — single Zustand store

`src/store/useStore.ts`, wrapped in `persist`.

### Slices and actions

```
theme          toggleTheme
catalog        addProduct updateProduct removeProduct resetCatalog
slides         addSlide updateSlide removeSlide moveSlide resetSlides
settings       updateSettings resetSettings
cart           addToCart removeFromCart setQuantity clearCart
wishlist       toggleWishlist
recentlyViewed markViewed          (capped at 6)
promo          applyPromo clearPromo
drawer         openDrawer closeDrawer   (lastAdded, drawerOpen)
buyNowLine     setBuyNow
orders         addOrder              (also lastOrder)
accounts       signUp signIn ownerSignIn signOut   (session)
```

### Critical behaviours

- `addToCart(product, size, colour, quantity)` — line id is
  `${product.id}::${size}::${colour}`. Same product in two colours = two lines.
- `removeProduct(id)` also strips the product from cart, wishlist and
  recentlyViewed, and **unlinks** (does not delete) any slide pointing at it —
  the slide keeps its own headline, copy and media.
- `addOrder(order)` decrements `stock` on every purchased product.
- `moveSlide(id, ±1)` swaps adjacent entries; no-ops at the ends.

### Commerce constants

```
TAX_RATE                0.18
SHIPPING_FLAT           60      (GH₵)
FREE_SHIPPING_THRESHOLD 1500    (GH₵)

Promo codes:  MAFIA10  → 10% off
              MAFIA20  → 20% off
              FREESHIP → free shipping
```

`computeTotals(lines, promo)` returns `{subtotal, discount, shipping, tax,
total}`. Tax applies to the discounted subtotal. Shipping is free at zero
subtotal, with FREESHIP, or at/above the threshold.

`formatPrice(n)` → `"GH₵ " + n.toLocaleString("en-GH", {min/maxFractionDigits: 2})`

### Persistence

```ts
{ name: "mafia-worldwide", version: 4, partialize: …, migrate: … }
```

Persist: `theme, catalog, slides, settings, cart, wishlist, recentlyViewed,
promo, orders, lastOrder, accounts, session`.

**Version the store and write a migrate branch whenever stored data changes
shape.** Without it, returning visitors load stale state — e.g. a catalog with
no `colours` field will crash the colour selector.

---

## 7. Routes

```
/                       Home — the runway
/shop                   → redirect /shop/all
/shop/:category         Collection grid (all | new | apparel | headwear
                                        | accessories | archive)
/product/:slug          Product detail
/cart                   Cart
/checkout               Checkout  (?mode=buynow for single-item)
/confirmation           Order confirmation
/journal                Editorial index
/journal/:slug          Article
/wishlist               Saved items
/account                Account (3 states: guest / customer / owner)
/signin                 Sign in + create account (tabbed)
/admin/login            Owner access
/admin                  Owner panel (guarded, redirects if not owner)
/shipping /sizing /faq /about /stockists /privacy /terms   Info pages
*                       404
```

**Layout rule:** home renders the fullscreen fixed runway with a floating
scaled header and no footer. Every other route gets the announcement banner, a
sticky header, page content and the footer.

---

## 8. Component inventory

```
components/
  Header.tsx              floating (home) vs sticky (elsewhere)
  BottomNav.tsx           floating pill nav, mobile sheet under 860px
  Footer.tsx              4 columns + newsletter + socials
  Runway.tsx              THE hero carousel — see §9
  Carousel.tsx/.css       slide carousel — see §11
  SplashScreen.tsx/.css   intro animation — see §10
  ProductCard.tsx         grid card, quick-add, wishlist, colour dots
  GarmentSwatch.tsx       photo-or-silhouette wrapper + ColourDots
  GarmentShape.tsx        9 SVG garment silhouettes
  SearchOverlay.tsx       fullscreen search, ⌘K
  CartNotificationDrawer  slide-down "just added"
  Accordion.tsx           PDP specs, info pages
  Toast.tsx               context provider, 2.6s auto-dismiss
  Icons.tsx               inline stroke SVGs
  admin/CarouselManager.tsx
  admin/BrandingEditor.tsx
```

### Navigation

A floating pill bar, `position: fixed; bottom: 20px; left: 50%`. Structure:
search icon → links pill (600px wide, `justify-content: space-between`) →
wishlist → account → cart. Icon pills are 28×28 circles with
`backdrop-filter: blur(20px)`. Badges (cart count, wishlist count) sit at
`top: -5px; right: -5px`.

Under 860px the links pill hides and a hamburger opens a fullscreen sheet with
28px uppercase links.

---

## 9. THE RUNWAY — full algorithm

The hero carousel. Garments walk toward the viewer along a perspective path.
This section gives every constant; it cannot be reverse-engineered by eye.

### Stage

```
Stage:  1440 × 900, position fixed, bottom 0, left 50%,
        transform-origin bottom center, overflow hidden
Model:  1200 × 2980 each, position absolute, transform-origin 0 0
```

Cover-scale the stage on mount and resize:

```js
scale = Math.max(window.innerWidth / 1440, window.innerHeight / 900);
stage.style.transform = `translateX(-50%) scale(${scale})`;
```

The floating header is scaled by the same factor so it tracks the stage.

### Path keyframes

Nine control points. `q` (path position) runs 0 → 8.

```js
const CX = [-96.5, -1.0, 108.5, 263, 460.5, 694, 1013, 1422.5, 1832];
const BY = [506, 521, 554, 600, 662, 736, 831, 961, 1091];
const SC = [0.034167, 0.046667, 0.0675, 0.098333, 0.139167,
            0.188333, 0.251667, 0.339167, 0.4572];
```

`CX` = centre x, `BY` = baseline y (feet), `SC` = scale. A look enters tiny at
far left (scale 0.034) and exits huge at far right (scale 0.457).

### Interpolation — use a spline, not lerp

Linear interpolation between keyframes changes velocity abruptly at each of the
nine points, which reads as a visible stutter. Use Catmull-Rom:

```js
function spline(points, i, f) {
  const p0 = points[Math.max(i - 1, 0)];
  const p1 = points[i];
  const p2 = points[Math.min(i + 1, points.length - 1)];
  const p3 = points[Math.min(i + 2, points.length - 1)];
  const t2 = f * f, t3 = t2 * f;
  return 0.5 * (2*p1 + (-p0 + p2)*f
              + (2*p0 - 5*p1 + 4*p2 - p3)*t2
              + (-p0 + 3*p1 - 3*p2 + p3)*t3);
}
```

### Placement

```js
function place(el, q) {
  let i = Math.floor(q), f = q - i;
  if (i >= 8) { i = 7; f = 1; }          // parks off-stage right
  const s  = spline(SC, i, f);
  const cx = spline(CX, i, f);
  const by = spline(BY, i, f);
  const x = cx - (1200 * s) / 2;
  const y = by - 2980 * s;
  el.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`;
  el.style.zIndex = String(Math.round(s * 10000));   // near looks in front
}
```

### Timing

```js
const PERIOD   = 8;     // path length in units
const SLOT_MS  = 4000;  // ms per unit — full walk ≈ 32s
const MAX_LOOKS = 7;    // slides on the runway
const SPACING  = 1.7;   // gap between looks, in path units
const MAX_FRAME_MS = 48;
```

**Spacing must be a constant, not `PERIOD / count`.** Deriving it from the
count means adding slides packs them tighter. With a fixed 1.7 the cycle is
`max(count × SPACING, PERIOD + SPACING)`, longer than the visible path, so
roughly five looks are on stage and the rest wait off-screen — that is what
creates the gaps.

```js
const cycle = Math.max(items.length * SPACING, PERIOD + SPACING);
prog = (prog + Math.min(dt, MAX_FRAME_MS) / SLOT_MS) % cycle;
for (let i = 0; i < items.length; i++)
  place(el[i], (i * SPACING + prog) % cycle);
```

Clamping `dt` stops a backgrounded tab from lurching on return. Looks past
`PERIOD` are parked at `CX[8] = 1832` — off-stage on a 1440-wide stage — so the
cycle wrap is invisible.

### Interaction

- **Hover** any look → pause the loop, add `.dimmed` to all others
  (`opacity: var(--dim-opacity)`).
- **Click** → open detail: fade all other looks to 0, move the clicked look to
  screen centre at 90% viewport height (min 300px side margins, 40px on mobile)
  with `transition: transform 0.65s cubic-bezier(0.65, 0, 0.35, 1)`,
  `z-index: 200000`. Push a history entry.
- **Close** via Escape or browser back → restore.
- Detail shows two fixed panels: left (headline, description, category), right
  (serif price, CTA button, View details, Close).

Run the loop in a single `requestAnimationFrame`, writing transforms directly
to refs. Do **not** drive this with React state — 60fps re-renders will choke.

---

## 10. Splash screen

`SplashScreen.tsx` + `SplashScreen.css`. Pure CSS, no animation library.

Fullscreen black `#000000` overlay, `z-index: 999999`, centred logo that fades
in, scales up, rotates a full 360°, fades out; then the black veil lifts.

```
0.00–0.45s  logo fades in from scale 0.55
0.45–1.90s  scales to 1.12 while rotating 360°
1.90–2.30s  logo fades out
2.20–2.80s  veil fades, revealing the site
2.92s       component unmounts
```

Logo animation `2.3s`, veil `2.8s`, both
`cubic-bezier(0.16, 1, 0.3, 1) forwards`. Veil keyframes hold opacity 1 until
78%, then go to 0.

### Required logic

- Session key `mafia-splash-played`, so it plays **once per tab session** — not
  on refresh or internal navigation.
- **Read `sessionStorage` inside the `useState` initialiser, not an effect.**
  In an effect the overlay paints for one frame on every navigation — a visible
  black flash on each route change.
- Wrap all storage access in `try/catch`; it throws in some private-browsing
  modes and would otherwise crash the app on load.
- `pointer-events: none` so clicks never land on the site mid-fade.
- Set `document.body.style.overflow = "hidden"` while up; restore on cleanup.
- `if (!visible) return null` — fully unmounted, not just hidden.
- Under `prefers-reduced-motion`: 600ms hold, no spin.
- Logo import point clearly marked as a single top-level constant.

---

## 11. Slide carousel

`Carousel.tsx` + `Carousel.css`. Pure CSS transitions.

Reads the same `slides` from the store as the runway, so one admin panel drives
both. A flex track moved with
`transform: translate3d(-${index * 100}%, 0, 0)` and
`transition: transform 0.65s cubic-bezier(0.16, 1, 0.3, 1)`.

Each slide is a two-column grid: media left, copy right (headline, description,
serif price, CTA). Stacks to one column under 860px.

- Auto-advance every 5000ms.
- Prev / next arrows (44px circles, vertically centred, inset 16px).
- Indicator dots; the active dot widens to a 26px pill.
- Pause on `mouseenter` **and** on focus; resume on leave/blur.
- Pause on `visibilitychange` so slides don't race in a background tab.
- Arrow-key navigation; wraps both directions.
- **The autoplay effect must depend on `index`** so a manual jump restarts the
  interval — otherwise clicking next can be followed 200ms later by an
  automatic advance.
- Full ARIA: `aria-roledescription="carousel"`, per-slide
  `aria-roledescription="slide"`, live region announcing position.

---

## 12. Garment silhouettes

Most products have no photo. Rather than grey boxes, render each as an SVG
garment silhouette in its actual colourway with its `graphicText` on the chest.

`GarmentShape.tsx` holds nine paths in a `200 × 210` viewBox: `tee, crop, tank,
hoodie, jersey, pants, cap, snapback, shirt`. Fill with `colour.hex`, stroke
`colour.ink` at 0.22 opacity. Add detail overlays: hood + pocket on hoodies,
V-collar on jerseys, brim shadow on caps, placket line on shirts.

Chest text wraps to a maximum of three lines of ~13 characters; font size
17/14/12px for 1/2/3 lines.

**The wrapping anchor must be `display: block; width: 100%; height: 100%`** —
as a flex child it otherwise collapses to content size and the swatch will not
fill its card. Use `overflow-wrap: break-word`, never `anywhere`, or "MAFIA"
breaks mid-word.

`GarmentSwatch.tsx` picks photo → silhouette, and infers a shape from name/tags
when `silhouette` is unset. Sizes: `card`, `hero`, `thumb`.

---

## 13. Commerce flows

**Product page** — sticky gallery with colourway thumbnails; brand, title,
serif price with struck compare-at, stock indicator (green in stock / amber ≤15
"Only N left" / red sold out), colourway buttons, size grid, quantity stepper,
Add to cart / Buy it now / Save for later, accordion (Highlights, Details,
Shipping & Returns, Care), share row, related products.

Selecting a size is required — show an inline error and a toast otherwise.

**Cart** — line items with colour and size, quantity steppers (decrementing
below 1 removes), remove links, promo code entry, free-shipping progress bar,
sticky order summary.

**Checkout** — two columns, shipping form + payment method, sticky summary.
Payment methods: Credit Card, PayPal, **Mobile Money** (MTN / Telecel /
AirtelTigo — essential for Ghana), Bank Transfer. Validate required fields
inline. Prefill name and email from the session. Simulate a 1.5s process, then
create the order and route to confirmation. `?mode=buynow` checks out a single
item without touching the cart.

**Confirmation** — order number, full receipt, itemised totals.

---

## 14. Accounts and owner access

`/signin` — tabbed Sign in / Create account. Validates email format, 8-char
minimum, password confirmation, duplicate emails. Passwords stored as SHA-256
hex via `crypto.subtle`.

`/admin/login` — separate owner gate.

```
owner@mafiawrldwideclothing.com  /  MAFIA-ADMIN
```

Kept in `src/config/admin.ts` with a `SHOW_DEMO_HINT` flag.

**State plainly, in the UI and the code, that this is not real security.** With
no server the passcode ships inside the JS bundle; anyone can read it. Hashing
only avoids literal plaintext in `localStorage` — it is unsalted, with no rate
limiting and no server check. Both must move to a backend before real orders.

`/admin` redirects to the login when there is no owner session.

---

## 15. Owner panel — five tabs

Stat tiles across the top: products, units in stock, inventory value, low/sold
out counts, orders and revenue.

1. **Inventory** — table with inline price / stock / category editing saving on
   change, ± stock steppers, status pills, name filter, two-step delete
   (Remove → Confirm/Cancel), restore-starter-catalog.
2. **Add item** — name, category, price, compare-at, stock, sizes, colourways
   (comma-separated names resolved against a palette), graphic text,
   description, details, highlights, tags, New Arrivals toggle, image upload
   with live preview. Auto-generates a de-duplicated slug and uppercases names.
3. **Carousel** — ordered slide list with ↑/↓ reordering, thumbnail, visibility
   toggle, expandable editor (headline, linked product, description, CTA label,
   CTA link, image/video upload), add and delete. Greys out position 8+ since
   only seven walk.
4. **Branding** — logo and favicon upload with preview and revert; eight copy
   fields (brand name, tagline, runway cue, banner text + enable toggle,
   collection subtitle, journal subtitle, footer blurb, newsletter note). Saves
   on keystroke; favicon swaps the `<link rel="icon">` live.
5. **Orders** — every order with customer, line items, payment method, total.

Upload caps, enforced with clear errors: 1.2MB images, 2.5MB video, 400KB brand
assets. `localStorage` allows roughly 5MB in total.

---

## 16. Journal

`/journal` with category filters (Everything, Drops, Lookbook, Community,
Notes), a large lead article and a card grid. Articles at `/journal/:slug`
render body blocks where a `## ` prefix becomes a subheading, then a share row
and a "Featured in this story" product grid.

Six to seven posts covering: what the acronym means, the Family Business cap
drop, Member Since 2023, the graffiti capsule lookbook, the pink Spoil Me With
Loyalty capsule, a note on GSM and fabric selection, and building in Accra.

**Validate that every `featured` slug resolves against the catalog** — renaming
a product silently breaks these.

---

## 17. CSS architecture

One `src/styles/global.css`, numbered sections in this order:

```
 1 Tokens & theming        11 Confirmation
 2 Header & logo           12 Search overlay
 3 Pill navigation         13 Footer
 4 Runway stage            14 Auth
 5 Page shell              15 Owner panel
 6 Product grid            16 Toasts
 7 Product detail          17 Journal
 8 Cart drawer             18 Brand flourishes
 9 Cart page               19 Garment swatches
10 Checkout                20 Admin carousel & branding
```

Never hardcode a colour outside §1 — always a token, or light/dark breaks.
Breakpoints: 1000px (two-col → one), 860px (nav collapses), 700px, 520px.

---

## 18. Constraints to state up front

- **No backend.** Catalog, orders, accounts and uploads all live in
  `localStorage`, scoped to one browser on one device.
- **~5MB storage ceiling** shared across everything; data-URL media is the
  first thing to exhaust it.
- **Checkout is simulated** — no payment taken, nothing transmitted.
- **Owner auth is cosmetic** (§14).
- Product photography is mostly absent; silhouettes stand in.

---

## 19. Acceptance checklist

- [ ] `npm run build` passes — `tsc -b` type-checks every file, unused ones included
- [ ] Light and dark both correct on every page; no hardcoded colours outside §1
- [ ] Runway: ~5 looks visible with clear gaps, smooth (no keyframe stutter),
      hover pauses and dims, click opens detail, Escape and back close it
- [ ] Splash plays once per session, never flashes on navigation, fully unmounts
- [ ] Carousel: autoplays, pauses on hover, resumes on leave, arrows/dots work,
      manual jump restarts the interval
- [ ] Same colourway in two colours = two distinct cart lines
- [ ] Removing a product clears it from cart/wishlist and unlinks its slide
- [ ] Ordering decrements stock
- [ ] `/admin` redirects to login without an owner session
- [ ] Branding edits reach the frontend without a reload
- [ ] Every journal `featured` slug resolves
- [ ] Reduced-motion honoured throughout
- [ ] Responsive at 1440 / 1000 / 860 / 520

---

## 20. Pitfalls that cost real time

1. **SVG with only a `viewBox`** — Chrome reports `naturalWidth: 0` and
   collapses it. Always add explicit `width` and `height`.
2. **`--` inside an XML comment** makes an SVG malformed; browsers refuse to
   decode it with no console error.
3. **Reading `sessionStorage` in an effect** rather than the `useState`
   initialiser causes a one-frame black flash on every navigation.
4. **Runway spacing derived from item count** makes looks tighter as you add
   them. Use a constant.
5. **Linear interpolation between path keyframes** produces a visible stutter.
   Use Catmull-Rom.
6. **Autoplay effect not depending on `index`** lets a manual jump be
   overridden by an automatic advance moments later.
7. **A flex-child anchor around a swatch** collapses to content size.
8. **Forgetting to bump the persist version** leaves returning visitors on
   stale state that crashes against new component expectations.
9. **Driving the runway from React state** instead of refs + rAF will not hold
   60fps.
