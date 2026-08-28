# Editing Guide — where to change what

Every editable spot in the code is marked with `>>> EDIT`.
To find them all at once, search the project for:  **>>> EDIT**

Line numbers below were correct when this was written. If they drift,
search for the quoted text instead — that always works.

---

## FIRST: two places content lives

This trips everyone up, so read it once.

| | |
|---|---|
| **The code files** below | the **starting** content a brand-new visitor sees |
| **The owner panel** (`/admin`) | the **live** content you actually see day to day |

Editing the owner panel does **not** change these files, and editing these
files does **not** change what you already see in your browser (your browser
is holding its own saved copy).

To make a code change show up in your browser, open the owner panel and use
the reset buttons — "Restore starter catalog" or "Reset all to defaults".

---

## Change the brand — name, creed, social links

**File:** `src/config/brand.ts`

| Line | What |
|---|---|
| 10 | Brand name, creed, domain, support email |
| 35 | Instagram / TikTok / X / Snapchat links |

Add or remove socials freely — the footer renders whatever is in that list.

---

## Change the owner login

**File:** `src/config/admin.ts`

| Line | What |
|---|---|
| 18 | Owner email |
| 19 | Owner passcode |
| 24 | `false` hides the credentials from the login screen |

**Change these before anyone else uses the site.** And note the warning at the
top of that file: this is not real security. There is no server, so the
passcode sits inside the JavaScript where anyone can read it.

---

## Add, remove or edit products

**File:** `src/data/products.ts`

| Line | What |
|---|---|
| 8 | Size runs (XS–XXL, waist sizes, ONE SIZE) |
| 14 | Colourways — `hex` is the garment, `ink` is the print on it |
| 36 | **The catalog itself** |
| 462 | The shop menu and its order |

To add a product, copy an entire `{ ... }` block and change the values.
`slug` must be unique — it becomes the web address.

**Easier alternative:** add products from the owner panel instead. No code, and
it takes effect immediately.

---

## Change prices, tax, shipping, discount codes

**File:** `src/store/useStore.ts`

| Line | What |
|---|---|
| 25 | Discount codes |
| 50 | Tax rate (`0.18` = 18%) |
| 52 | Flat shipping fee |
| 54 | Spend above this = free shipping |
| 33 | Default banner, subtitles, footer text |
| 344 | Saved-data version — see warning below |

**About that last one:** if you change the *shape* of saved data (adding a new
field to products, for example), increase `version` by 1. Otherwise people who
have used the site before will load their old saved data into new code, and
things break in confusing ways.

---

## Change colours and fonts

**File:** `src/styles/global.css`

| Line | What |
|---|---|
| 26 | **Light mode** colours |
| 53 | **Dark mode** colours |
| 45 | Fonts and the shared animation curve |

One rule: never write a colour anywhere else in the file. Always use these
variables (`var(--text-color)` etc). Hardcode a colour and it will look wrong
in one of the two modes.

The file is split into 20 numbered sections, listed at the top.

---

## Change the home carousel (the runway)

**File:** `src/components/Runway.tsx`

| Line | What |
|---|---|
| 17 | Walk speed — higher is slower |
| 20 | How many looks walk at once |
| 27 | Gap between looks — higher is more spread out |

Those three are safe to change. **Leave `CX`, `BY` and `SC` alone** — they are
the perspective path the garments walk along, and changing them by hand will
make the motion wrong in ways that are very hard to undo.

To change *which* products appear, use the owner panel's Carousel tab.

---

## Change the slide carousel (shop pages)

**File:** `src/components/Carousel.tsx`

| Line | What |
|---|---|
| 23 | How long each slide holds |

---

## Change the intro splash

**File:** `src/components/SplashScreen.tsx`

| Line | What |
|---|---|
| 9 | Your logo — put the file in `public/` |
| 17 | Total length |

If you change the length, change the timings in `SplashScreen.css` to match,
or the logo and the black screen will fall out of step.

To stop it replaying while you work on it, open the browser console and run:
`sessionStorage.removeItem('mafia-splash-played')`

---

## After any code change

The site rebuilds automatically while `npm run dev` is running — just refresh.

Before publishing, run `npm run build`. If it prints errors, something is
broken; the errors name the file and line. Nothing is published until that
command succeeds.

---

## Things NOT to edit unless you know why

| File | Why |
|---|---|
| `package-lock.json` | Auto-generated dependency record |
| `node_modules/` | Downloaded libraries — never edit |
| `dist/` | The built output, overwritten each build |
| `src/components/GarmentShape.tsx` | Hand-plotted SVG garment outlines |
| `CX` / `BY` / `SC` in `Runway.tsx` | The runway perspective path |
