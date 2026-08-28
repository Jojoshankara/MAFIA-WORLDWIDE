/* ============================================================
   OWNER / ADMIN ACCESS
   NOT REAL SECURITY — there is no server, so this passcode is
   inside the JavaScript and anyone can read it. It keeps casual
   visitors out of the admin screens, nothing more.
   ============================================================ */
/**
 * Owner (admin) access for this demo storefront.
 *
 * This is a front-end-only build: there is no server to check credentials
 * against, so the owner passcode lives here in the bundle and anyone who reads
 * the JavaScript can find it. It gates the UI, nothing more.
 *
 * Before this store handles real money or real stock, move owner auth to a
 * backend session (or an auth provider) and delete this file.
 */
// >>> EDIT: the owner login. Change both of these before anyone else uses the site.
export const OWNER_EMAIL = "owner@mafiawrldwideclothing.com";
export const OWNER_PASSCODE = "MW-8XL2K-NP5MS";
export const OWNER_NAME = "Store Owner";

/** Shows the demo credentials on the login screen. Set false for a demo/pitch. */
// >>> EDIT: set to false to stop showing the demo credentials on the login screen.
export const SHOW_DEMO_HINT = false;
