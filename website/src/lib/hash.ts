/**
 * SHA-256 hex digest.
 *
 * NOTE: this is a client-side demo storefront with no backend. Hashing here
 * only avoids storing passwords as literal plaintext in localStorage — it is
 * NOT authentication security. Anyone with access to the browser can read the
 * stored hashes and there is no salt, no rate limiting and no server check.
 * Move accounts to a real backend before taking real orders.
 */
export async function sha256(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
