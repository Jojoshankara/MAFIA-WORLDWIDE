import type { CurrencyCode } from "../types";

/* ============================================================
   CURRENCY
   The shop sells in cedis and always has, so GHS is the default
   everywhere. These exist because a product can now be priced in
   something else, and the symbol has to travel with the number —
   a price rendered in the wrong currency is worse than no price.
   ============================================================ */

const SYMBOLS: Record<CurrencyCode, string> = {
  GHS: "GH₵",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

/** Locale per currency, so separators and grouping look native. */
const LOCALES: Record<CurrencyCode, string> = {
  GHS: "en-GH",
  USD: "en-US",
  EUR: "de-DE",
  GBP: "en-GB",
};

export const CURRENCIES: CurrencyCode[] = ["GHS", "USD", "EUR", "GBP"];

export function currencySymbol(code: CurrencyCode = "GHS"): string {
  return SYMBOLS[code] ?? SYMBOLS.GHS;
}

/** Format an amount in its own currency. */
export function formatMoney(
  amount: number,
  code: CurrencyCode = "GHS"
): string {
  const locale = LOCALES[code] ?? LOCALES.GHS;
  return `${currencySymbol(code)} ${amount.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
