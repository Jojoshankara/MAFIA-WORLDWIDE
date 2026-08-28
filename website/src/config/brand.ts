/* ============================================================
   BRAND IDENTITY
   Name, creed, domain and social links.
   Change things here and they update across the whole site.
   Search this file for ">>> EDIT" to find the editable parts.
   ============================================================ */
/** Single source of truth for Mafia Worldwide brand identity. */

// >>> EDIT: brand name, creed and contact details all live in this block.
export const BRAND = {
  /** Display name used in headings and titles. */
  name: "MAFIA",
  /** Full legal/marketing name. */
  fullName: "MAFIA WORLDWIDE",
  /** Stylised wordmark — the A's are Greek capital lambda, as used on their socials. */
  stylised: "MΛFIΛ",
  /** The acronym the brand is built on. */
  tagline: "Making Ambitions Flourish In Action",
  /** Short form for banners and CTAs. */
  shortTagline: "Making Ambitions Flourish In Action",
  domain: "mafiawrldwideclothing.com",
  url: "https://mafiawrldwideclothing.com",
  supportEmail: "hello@mafiawrldwideclothing.com",
  /** Registered mark shown beside the wordmark. */
  mark: "®",
} as const;

export interface SocialLink {
  label: string;
  handle: string;
  href: string;
}

// >>> EDIT: social links. Add or remove entries — the footer renders whatever is here.
export const SOCIALS: SocialLink[] = [
  {
    label: "Instagram",
    handle: "@mafiawrldwideonline",
    href: "https://www.instagram.com/mafiawrldwideonline",
  },
  {
    label: "TikTok",
    handle: "@mafiawrldwideonline",
    href: "https://www.tiktok.com/@mafiawrldwideonline",
  },
  {
    label: "X",
    handle: "@mafiaclothingb",
    href: "https://x.com/mafiaclothingb",
  },
  {
    label: "Snapchat",
    handle: "@mafiawrldwide",
    href: "https://www.snapchat.com/@mafiawrldwide",
  },
];
