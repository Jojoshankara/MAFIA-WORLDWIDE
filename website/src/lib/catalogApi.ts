import { requireSupabase, supabase } from "./supabase";
import type {
  CareInstructions,
  EntranceSettings,
  ProductImage,
  ProductSpec,
  ProductVariant,
  SizeGuide,
  CarouselSettings,
  Order,
  Category,
  Colourway,
  HeroSettings,
  MediaKind,
  Product,
  SiteSettings,
  Slide,
} from "../types";
import { DEFAULT_CAROUSEL, DEFAULT_ENTRANCE, DEFAULT_HERO, safeCarousel } from "../config/hero";

/* ============================================================
   CATALOGUE API
   Reading and writing the shop, and translating between the
   database's shape and the app's.

   The two shapes differ on purpose. Postgres stores money as
   integer minor units, names columns with underscores, and keeps
   colourways in their own table. The app's Product type predates
   all of that and is what every component already speaks. Rather
   than rewrite the UI, the mapping lives here — one file that
   knows both, so nothing else has to.
   ============================================================ */

/** Money crosses the wire as integer minor units; the UI works in cedis. */
const toMajor = (minor: number) => minor / 100;
const toMinor = (major: number) => Math.round(major * 100);

/* ---------- row shapes, as they come back from Postgres ---------- */

interface ColourwayRow {
  position: number;
  name: string;
  hex: string;
  ink: string;
  images: string[] | null;
}

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  price_minor: number;
  compare_at_minor: number | null;
  img: string | null;
  category: string;
  sizes: string[] | null;
  graphic_text: string | null;
  silhouette: string | null;
  highlights: string[] | null;
  details: string;
  tags: string[] | null;
  stock: number;
  is_new: boolean;
  position: number;
  product_colourways?: ColourwayRow[] | null;

  /* ---- the detail page ---- */
  currency?: string | null;
  model_height?: string | null;
  sample_size?: string | null;
  back_link?: string | null;
  specs?: ProductSpec[] | null;
  size_guide?: Partial<SizeGuide> | null;
  care?: Partial<CareInstructions> | null;
  product_images?: ProductImageRow[] | null;
  product_variants?: ProductVariantRow[] | null;
  product_recommendations?: { recommended_id: string; position: number }[] | null;
}

interface ProductImageRow {
  id: string;
  url: string;
  alt: string;
  focal_x: number;
  focal_y: number;
  scale: number;
  position: number;
}

interface ProductVariantRow {
  size: string;
  visible: boolean;
  in_stock: boolean;
  position: number;
}

interface SlideRow {
  id: string;
  product_id: string | null;
  media_src: string | null;
  media_kind: string | null;
  media_poster: string | null;
  media_alt: string | null;
  media_options: Record<string, unknown> | null;
  headline: string | null;
  description: string | null;
  cta_href: string | null;
  cta_label: string;
  visible: boolean;
  position: number;
}

/**
 * Everything a product needs to render, in one query.
 *
 * Named once because there are three call sites, and a read that
 * forgot a relation would not fail — it would quietly return a
 * product whose detail page looked unedited.
 */
const SELECT_PRODUCT =
  "*, product_colourways(*), product_images(*), product_variants(*), " +
  /* `product_recommendations` points at `products` twice — once for the
     product that owns the list and once for the product being
     recommended — so the relationship has to be named. Without it
     PostgREST refuses the whole query rather than guessing, and the
     shop falls back to the packaged catalogue with a 300 in the log. */
  "product_recommendations!product_recommendations_product_id_fkey(recommended_id, position)";

/* ---------- row -> app ---------- */

function toColourway(row: ColourwayRow): Colourway {
  return {
    name: row.name,
    hex: row.hex,
    ink: row.ink,
    images: row.images?.length ? row.images : undefined,
  };
}

export function toProduct(row: ProductRow): Product {
  const colours = (row.product_colourways ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map(toColourway);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    desc: row.description,
    price: toMajor(row.price_minor),
    compareAt:
      row.compare_at_minor != null ? toMajor(row.compare_at_minor) : undefined,
    img: row.img,
    category: row.category as Category,
    sizes: row.sizes ?? [],
    // Never empty: the swatch renderer and the cart both index colours[0],
    // and a product saved without one would crash the grid.
    colours: colours.length
      ? colours
      : [{ name: "Default", hex: "#111111", ink: "#f5f5f5" }],
    graphicText: row.graphic_text ?? undefined,
    silhouette: (row.silhouette as Product["silhouette"]) ?? undefined,
    highlights: row.highlights ?? [],
    details: row.details,
    tags: row.tags ?? [],
    stock: row.stock,
    isNew: row.is_new,

    /* ---- detail page ----
       Left undefined rather than defaulted when the database has
       nothing, so the page can tell "the owner set this to empty"
       apart from "the owner has not been here yet" and fall back. */
    currency: (row.currency as Product["currency"]) ?? "GHS",
    modelHeight: row.model_height ?? undefined,
    sampleSize: row.sample_size ?? undefined,
    backLink: row.back_link ?? undefined,
    specs: row.specs?.length ? row.specs : undefined,
    images: row.product_images?.length
      ? row.product_images
          .slice()
          .sort((a, b) => a.position - b.position)
          .map((i) => ({
            id: i.id,
            url: i.url,
            alt: i.alt ?? "",
            focalX: i.focal_x ?? 0.5,
            focalY: i.focal_y ?? 0.5,
            scale: i.scale ?? 1,
          }))
      : undefined,
    variants: row.product_variants?.length
      ? row.product_variants
          .slice()
          .sort((a, b) => a.position - b.position)
          .map((v) => ({
            size: v.size,
            visible: v.visible,
            inStock: v.in_stock,
          }))
      : undefined,
    sizeGuide: row.size_guide && Object.keys(row.size_guide).length
      ? {
          notes: row.size_guide.notes ?? "",
          columns: row.size_guide.columns ?? [],
          rows: row.size_guide.rows ?? [],
        }
      : undefined,
    care: row.care && Object.keys(row.care).length
      ? {
          composition: row.care.composition ?? "",
          washing: row.care.washing ?? "",
          drying: row.care.drying ?? "",
          ironing: row.care.ironing ?? "",
          other: row.care.other ?? "",
        }
      : undefined,
    recommendations: row.product_recommendations?.length
      ? row.product_recommendations
          .slice()
          .sort((a, b) => a.position - b.position)
          .map((r) => r.recommended_id)
      : undefined,
  };
}

function toSlide(row: SlideRow): Slide {
  const opts = row.media_options ?? {};
  return {
    id: row.id,
    productId: row.product_id,
    media: row.media_src,
    mediaType: row.media_kind === "video" ? "video" : "image",
    richMedia: row.media_src
      ? {
          src: row.media_src,
          kind: (row.media_kind as MediaKind | null) ?? "image",
          poster: row.media_poster,
          alt: row.media_alt ?? "",
          autoRotate: opts.autoRotate !== false,
          interactive: opts.interactive !== false,
          loop: opts.loop !== false,
        }
      : null,
    headline: row.headline,
    description: row.description,
    ctaHref: row.cta_href,
    ctaLabel: row.cta_label,
    visible: row.visible,
  };
}

/* ---------- reads ---------- */

/** The whole shop front in one round trip. */
export async function fetchCatalog(): Promise<Product[]> {
  const { data, error } = await requireSupabase()
    .from("products")
    .select(SELECT_PRODUCT)
    .order("position", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as unknown as ProductRow[]).map(toProduct);
}

export async function fetchSlides(): Promise<Slide[]> {
  const { data, error } = await requireSupabase()
    .from("slides")
    .select("*")
    .order("position", { ascending: true });

  if (error) throw error;
  return (data as SlideRow[]).map(toSlide);
}

/**
 * Site settings, merged over the packaged defaults.
 *
 * The merge matters: hero and carousel are jsonb, so a row written before a
 * setting existed simply lacks that key. Without defaults underneath, a
 * newly added slider would arrive as undefined and reach the DOM.
 */
export async function fetchSettings(): Promise<Partial<SiteSettings>> {
  const { data, error } = await requireSupabase()
    .from("site_settings")
    .select(
      "branding, hero, carousel, hero_draft, carousel_draft, entrance, entrance_draft"
    )
    .eq("id", true)
    .maybeSingle();

  if (error) throw error;
  if (!data) return {};

  const branding = (data.branding ?? {}) as Partial<SiteSettings>;
  /* Drafts come back as they were left. They used to be forced to null here,
     which threw away whatever the owner had in progress the moment anything
     re-read the settings. */
  return {
    ...branding,
    hero: { ...DEFAULT_HERO, ...((data.hero ?? {}) as Partial<HeroSettings>) },
    heroDraft: data.hero_draft
      ? { ...DEFAULT_HERO, ...(data.hero_draft as Partial<HeroSettings>) }
      : null,
    carousel: safeCarousel({
      ...DEFAULT_CAROUSEL,
      ...((data.carousel ?? {}) as Partial<CarouselSettings>),
    }),
    carouselDraft: data.carousel_draft
      ? safeCarousel({
          ...DEFAULT_CAROUSEL,
          ...(data.carousel_draft as Partial<CarouselSettings>),
        })
      : null,
    entrance: {
      ...DEFAULT_ENTRANCE,
      ...((data.entrance ?? {}) as Partial<EntranceSettings>),
    },
    entranceDraft: data.entrance_draft
      ? {
          ...DEFAULT_ENTRANCE,
          ...(data.entrance_draft as Partial<EntranceSettings>),
        }
      : null,
  };
}

/* ---------- writes ----------
   Every one of these is refused by the database unless the caller holds a
   row in `admins`. The UI hides them from everyone else, but that is
   convenience; the policy is what enforces it. */

export async function insertProduct(product: Product): Promise<Product> {
  const db = requireSupabase();
  const { data, error } = await db
    .from("products")
    .insert({
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      description: product.desc,
      price_minor: toMinor(product.price),
      compare_at_minor:
        product.compareAt != null ? toMinor(product.compareAt) : null,
      img: product.img,
      category: product.category,
      sizes: product.sizes,
      graphic_text: product.graphicText ?? null,
      silhouette: product.silhouette ?? null,
      highlights: product.highlights,
      details: product.details,
      tags: product.tags,
      stock: product.stock,
      is_new: product.isNew ?? false,
    })
    .select("id")
    .single();

  if (error) throw error;
  await replaceColourways(data.id as string, product.colours);

  const { data: full, error: readErr } = await db
    .from("products")
    .select(SELECT_PRODUCT)
    .eq("id", data.id)
    .single();
  if (readErr) throw readErr;
  return toProduct(full as unknown as ProductRow);
}

export async function updateProduct(
  id: string,
  patch: Partial<Product>
): Promise<void> {
  const row: Record<string, unknown> = {};
  if (patch.slug !== undefined) row.slug = patch.slug;
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.desc !== undefined) row.description = patch.desc;
  if (patch.price !== undefined) row.price_minor = toMinor(patch.price);
  if (patch.compareAt !== undefined)
    row.compare_at_minor = patch.compareAt != null ? toMinor(patch.compareAt) : null;
  if (patch.img !== undefined) row.img = patch.img;
  if (patch.category !== undefined) row.category = patch.category;
  if (patch.sizes !== undefined) row.sizes = patch.sizes;
  if (patch.graphicText !== undefined) row.graphic_text = patch.graphicText ?? null;
  if (patch.silhouette !== undefined) row.silhouette = patch.silhouette ?? null;
  if (patch.highlights !== undefined) row.highlights = patch.highlights;
  if (patch.details !== undefined) row.details = patch.details;
  if (patch.tags !== undefined) row.tags = patch.tags;
  if (patch.stock !== undefined) row.stock = patch.stock;
  if (patch.isNew !== undefined) row.is_new = patch.isNew;

  if (Object.keys(row).length) {
    const { error } = await requireSupabase()
      .from("products")
      .update(row)
      .eq("id", id);
    if (error) throw error;
  }

  if (patch.colours) await replaceColourways(id, patch.colours);
}

/** Colourways are replaced wholesale: the owner edits them as a list. */
async function replaceColourways(productId: string, colours: Colourway[]) {
  const db = requireSupabase();
  const { error: delErr } = await db
    .from("product_colourways")
    .delete()
    .eq("product_id", productId);
  if (delErr) throw delErr;

  if (!colours.length) return;
  const { error } = await db.from("product_colourways").insert(
    colours.map((c, i) => ({
      product_id: productId,
      position: i,
      name: c.name,
      hex: c.hex,
      ink: c.ink,
      images: c.images ?? [],
    }))
  );
  if (error) throw error;
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await requireSupabase().from("products").delete().eq("id", id);
  if (error) throw error;
}

export async function saveSettings(
  settings: SiteSettings
): Promise<void> {
  /* Branding is everything that is not the four config blobs, so a new copy
     field needs no migration here. */
  const {
    hero,
    heroDraft,
    carousel,
    carouselDraft,
    entrance,
    entranceDraft,
    ...branding
  } = settings;

  const { error } = await requireSupabase().from("site_settings").upsert({
    id: true,
    branding,
    hero,
    carousel,
    // Unpublished work is saved too. Discarding it here is what lost the
    // owner's hero uploads: the file reached storage, the reference did not.
    hero_draft: heroDraft,
    carousel_draft: carouselDraft,
    entrance,
    entrance_draft: entranceDraft,
  });
  if (error) throw error;
}

export async function replaceSlides(slides: Slide[]): Promise<void> {
  const db = requireSupabase();
  const { error: delErr } = await db
    .from("slides")
    .delete()
    .not("id", "is", null);
  if (delErr) throw delErr;

  if (!slides.length) return;
  const { error } = await db.from("slides").insert(
    slides.map((s, i) => ({
      product_id: isUuid(s.productId) ? s.productId : null,
      media_src: s.richMedia?.src ?? s.media,
      media_kind: s.richMedia?.kind ?? (s.media ? s.mediaType : null),
      media_poster: s.richMedia?.poster ?? null,
      media_alt: s.richMedia?.alt ?? null,
      media_options: {
        autoRotate: s.richMedia?.autoRotate ?? true,
        interactive: s.richMedia?.interactive ?? true,
        loop: s.richMedia?.loop ?? true,
      },
      headline: s.headline,
      description: s.description,
      cta_href: s.ctaHref,
      cta_label: s.ctaLabel,
      visible: s.visible,
      position: i,
    }))
  );
  if (error) throw error;
}

/** Seed products carry ids like "mw-004"; database rows carry uuids. */
export function isUuid(value: string | null): value is string {
  return (
    !!value &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

export { supabase };

/* ---------- orders ---------- */

/**
 * Write an order and its lines.
 *
 * `user_id` is taken from the signed-in session and never from the email
 * typed at checkout. Accounts are not verified at the address, so trusting
 * the typed one would let anybody claim someone else's order history simply
 * by knowing their address — the leak the audit found, rebuilt server-side.
 */
export async function placeOrder(order: Order): Promise<string> {
  const db = requireSupabase();
  const { data: auth } = await db.auth.getUser();

  const { data, error } = await db
    .from("orders")
    .insert({
      order_number: order.orderNumber,
      user_id: auth.user?.id ?? null,
      email: order.customer.email,
      phone: order.customer.phone,
      first_name: order.customer.firstName,
      last_name: order.customer.lastName,
      ship_address: order.customer.shipping.address,
      ship_city: order.customer.shipping.city,
      ship_state: order.customer.shipping.state || null,
      ship_postal: order.customer.shipping.postal || null,
      ship_country: order.customer.shipping.country,
      payment_ref: order.paymentRef,
      payment_method: order.paymentMethod,
      // Deliberately not "paid": nothing has taken any money yet. Saying so
      // in the database would be the shop lying to itself.
      status: "pending",
      subtotal_minor: toMinor(order.subtotal),
      shipping_minor: toMinor(order.shipping),
      discount_minor: toMinor(order.discount),
      tax_minor: toMinor(order.tax),
      total_minor: toMinor(order.total),
    })
    .select("id")
    .single();

  if (error) throw error;
  const orderId = data.id as string;

  if (order.items.length) {
    const { error: lineErr } = await db.from("order_items").insert(
      order.items.map((line) => ({
        order_id: orderId,
        product_id: isUuid(line.productId) ? line.productId : null,
        name: line.name,
        slug: line.slug,
        size: line.size,
        colour: line.colour,
        img: line.img,
        unit_price_minor: toMinor(line.price),
        quantity: line.quantity,
      }))
    );
    if (lineErr) throw lineErr;
  }

  return orderId;
}

/** Orders belonging to the signed-in customer. RLS returns nothing to a guest. */
export async function fetchMyOrders(): Promise<Order[]> {
  const { data, error } = await requireSupabase()
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data as Record<string, never>[]).map((row) => {
    const r = row as unknown as {
      order_number: string; email: string; phone: string | null;
      first_name: string; last_name: string;
      ship_address: string; ship_city: string; ship_state: string | null;
      ship_postal: string | null; ship_country: string;
      payment_ref: string | null; payment_method: string | null;
      subtotal_minor: number; shipping_minor: number; discount_minor: number;
      tax_minor: number; total_minor: number; created_at: string; status: string;
      order_items: {
        product_id: string | null; name: string; slug: string | null;
        size: string; colour: string; img: string | null;
        unit_price_minor: number; quantity: number;
      }[];
    };
    return {
      orderNumber: r.order_number,
      userEmail: r.email,
      paymentRef: r.payment_ref ?? "",
      paymentMethod: r.payment_method ?? "",
      customer: {
        firstName: r.first_name,
        lastName: r.last_name,
        email: r.email,
        phone: r.phone ?? "",
        shipping: {
          address: r.ship_address,
          city: r.ship_city,
          state: r.ship_state ?? "",
          postal: r.ship_postal ?? "",
          country: r.ship_country,
        },
      },
      items: (r.order_items ?? []).map((l) => ({
        id: `${l.product_id ?? l.slug}::${l.size}::${l.colour}`,
        productId: l.product_id ?? "",
        name: l.name,
        slug: l.slug ?? "",
        size: l.size,
        colour: l.colour,
        img: l.img,
        price: toMajor(l.unit_price_minor),
        quantity: l.quantity,
      })),
      subtotal: toMajor(r.subtotal_minor),
      shipping: toMajor(r.shipping_minor),
      discount: toMajor(r.discount_minor),
      tax: toMajor(r.tax_minor),
      total: toMajor(r.total_minor),
      timestamp: r.created_at,
      status: r.status as Order["status"],
    };
  });
}

/* ============================================================
   RESTORING A BACKUP
   A restore used to rewrite local state, which was the whole
   shop when the whole shop lived in this browser. It is not
   any more, so a restore that stopped there would look like it
   worked and change nothing a customer could see.
   ============================================================ */

/**
 * Write a backup's contents back into the database.
 *
 * Products are matched on slug: an existing one is updated, a new one is
 * inserted. Products absent from the backup are deliberately **left alone**
 * rather than deleted — orders reference products, and silently removing
 * stock because it postdates the backup file would be a worse surprise than
 * leaving it. Slides and settings are replaced wholesale, which is what the
 * owner means by restoring them.
 *
 * Returns a short account of what happened, for the confirmation message.
 */
export async function restoreToDatabase(payload: {
  catalog: Product[];
  slides: Slide[];
  settings: SiteSettings;
}): Promise<{ updated: number; inserted: number }> {
  const db = requireSupabase();

  const { data: existing, error } = await db.from("products").select("id, slug");
  if (error) throw error;

  const bySlug = new Map(
    (existing as { id: string; slug: string }[]).map((r) => [r.slug, r.id])
  );

  let updated = 0;
  let inserted = 0;
  for (const product of payload.catalog) {
    const id = bySlug.get(product.slug);
    if (id) {
      await updateProduct(id, product);
      await replaceColourways(id, product.colours);
      updated++;
    } else {
      await insertProduct(product);
      inserted++;
    }
  }

  await saveSettings(payload.settings);
  await replaceSlides(payload.slides);

  return { updated, inserted };
}

/* ============================================================
   THE DETAIL PAGE, WRITTEN BACK
   The admin panel edits a whole Product and saves it here. The
   three lists are replaced rather than diffed: they are short,
   the owner reorders them constantly, and a diff that got the
   order wrong would be a subtler bug than a rewrite can produce.
   ============================================================ */

/**
 * Fields on `products` itself that the editor can change.
 *
 * This deliberately includes the four the general tab edits — title,
 * price, category and description. They are not "detail page" fields,
 * but the editor offers them, and an editor that shows a field it does
 * not save is worse than one that never showed it: the owner types a
 * new price, sees it in the preview, publishes, and the shop keeps the
 * old one without a word.
 */
export async function saveProductDetail(
  id: string,
  product: Product
): Promise<void> {
  const { error } = await requireSupabase()
    .from("products")
    .update({
      name: product.name,
      category: product.category,
      description: product.desc,
      details: product.details,
      price_minor: toMinor(product.price),
      currency: product.currency ?? "GHS",
      model_height: product.modelHeight ?? null,
      sample_size: product.sampleSize ?? null,
      back_link: product.backLink ?? null,
      specs: product.specs ?? [],
      size_guide: product.sizeGuide ?? {},
      care: product.care ?? {},
    })
    .eq("id", id);
  if (error) throw error;
}

export async function replaceImages(
  productId: string,
  images: ProductImage[]
): Promise<void> {
  const db = requireSupabase();
  const { error: delErr } = await db
    .from("product_images")
    .delete()
    .eq("product_id", productId);
  if (delErr) throw delErr;

  if (!images.length) return;
  const { error } = await db.from("product_images").insert(
    images.map((img, i) => ({
      product_id: productId,
      url: img.url,
      alt: img.alt ?? "",
      focal_x: clamp01(img.focalX),
      focal_y: clamp01(img.focalY),
      scale: Math.min(2, Math.max(0.5, img.scale ?? 1)),
      position: i,
    }))
  );
  if (error) throw error;
}

export async function replaceVariants(
  productId: string,
  variants: ProductVariant[]
): Promise<void> {
  const db = requireSupabase();
  const { error: delErr } = await db
    .from("product_variants")
    .delete()
    .eq("product_id", productId);
  if (delErr) throw delErr;

  if (!variants.length) return;
  const { error } = await db.from("product_variants").insert(
    variants.map((v, i) => ({
      product_id: productId,
      size: v.size,
      visible: v.visible,
      in_stock: v.inStock,
      position: i,
    }))
  );
  if (error) throw error;

  /* `products.sizes` stays in step because the grid, the cart and
     search all still read it. Only sizes a customer can actually
     choose belong in it. */
  const visible = variants.filter((v) => v.visible).map((v) => v.size);
  const { error: sizeErr } = await db
    .from("products")
    .update({ sizes: visible })
    .eq("id", productId);
  if (sizeErr) throw sizeErr;
}

export async function replaceRecommendations(
  productId: string,
  ids: string[]
): Promise<void> {
  const db = requireSupabase();
  const { error: delErr } = await db
    .from("product_recommendations")
    .delete()
    .eq("product_id", productId);
  if (delErr) throw delErr;

  /* Six is the cap the page is designed around, and a product can
     never recommend itself — the database says so too, but failing
     here gives the owner a message instead of an error code. */
  const clean = ids
    .filter((id, i, all) => id !== productId && all.indexOf(id) === i)
    .slice(0, 6);
  if (!clean.length) return;

  const { error } = await db.from("product_recommendations").insert(
    clean.map((recommended_id, i) => ({
      product_id: productId,
      recommended_id,
      position: i,
    }))
  );
  if (error) throw error;
}

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0.5));
}

/** Everything the detail page owns, saved together. */
export async function saveProductPage(product: Product): Promise<void> {
  if (!isUuid(product.id)) {
    throw new Error("This product has not been saved to the shop yet.");
  }
  await saveProductDetail(product.id, product);
  await replaceImages(product.id, product.images ?? []);
  await replaceVariants(product.id, product.variants ?? []);
  await replaceRecommendations(product.id, product.recommendations ?? []);
}
