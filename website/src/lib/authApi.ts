import { requireSupabase } from "./supabase";
import type { SessionUser } from "../types";

/* ============================================================
   AUTHENTICATION
   Supabase Auth replaces two things that were never security:

   - an owner passcode compiled into the public JavaScript, which
     anyone could read out of the bundle;
   - customer passwords hashed with unsalted SHA-256 and kept in
     localStorage, which a lookup table reverses instantly.

   Passwords are now never seen by this code. What arrives back is
   a signed session, and whether that session may write anything
   is decided by row level security, not by this file.
   ============================================================ */

/**
 * Whether the signed-in user is an owner.
 *
 * Asked of the database rather than read from the token: admin rights are a
 * row in `admins`, so revoking them takes effect on the next question rather
 * than whenever a token happens to expire. The policies consult the same
 * table, so the UI and the database can never disagree about who is an admin.
 */
async function isAdmin(): Promise<boolean> {
  const { data, error } = await requireSupabase().rpc("is_admin");
  if (error) return false;
  return data === true;
}

/** Build the app's session shape from whatever Supabase currently holds. */
export async function currentSession(): Promise<SessionUser | null> {
  const db = requireSupabase();
  const { data } = await db.auth.getUser();
  const user = data.user;
  if (!user) return null;

  const admin = await isAdmin();
  const name =
    (user.user_metadata?.full_name as string | undefined) ??
    user.email?.split("@")[0] ??
    "Account";

  return {
    name,
    email: user.email ?? "",
    role: admin ? "owner" : "customer",
  };
}

/** Returns a message to show the customer, or null when it worked. */
export async function signUp(
  fullName: string,
  email: string,
  password: string
): Promise<string | null> {
  const clean = email.trim().toLowerCase();
  if (!fullName.trim()) return "Enter your name";
  if (!/^\S+@\S+\.\S+$/.test(clean)) return "Enter a valid email address";
  // Supabase enforces its own minimum too; this is the friendlier message.
  if (password.length < 8) return "Password must be at least 8 characters";

  const { error } = await requireSupabase().auth.signUp({
    email: clean,
    password,
    options: { data: { full_name: fullName.trim() } },
  });

  if (error) {
    // "User already registered" is the one worth rewording.
    if (/already registered/i.test(error.message))
      return "An account with that email already exists";
    return error.message;
  }
  return null;
}

export async function signIn(
  email: string,
  password: string
): Promise<string | null> {
  const { error } = await requireSupabase().auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) {
    /* Deliberately not "no account with that email": telling a stranger
       which addresses are registered is a way of enumerating customers. */
    if (/invalid login/i.test(error.message))
      return "Email or password is incorrect";
    return error.message;
  }
  return null;
}

/**
 * Owner sign-in.
 *
 * The same call as a customer's — there is no separate owner credential any
 * more. What makes someone an owner is a row in `admins`, so signing in with
 * an account that has not been granted it lands you in the shop as a normal
 * customer rather than anywhere privileged.
 */
export async function ownerSignIn(
  email: string,
  password: string
): Promise<string | null> {
  const problem = await signIn(email, password);
  if (problem) return problem;

  if (!(await isAdmin())) {
    await signOut();
    return "That account does not have owner access.";
  }
  return null;
}

export async function signOut(): Promise<void> {
  await requireSupabase().auth.signOut();
}

/**
 * Sends the reset email.
 *
 * The link lands on /reset-password, which is the page that can actually
 * set one. It used to point at /account, which meant the customer arrived
 * signed in with no way to change the password they had forgotten — the
 * email worked and the journey still ended nowhere.
 */
export async function requestPasswordReset(email: string): Promise<string | null> {
  const { error } = await requireSupabase().auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo: `${window.location.origin}/reset-password` }
  );
  /* Deliberately not reporting "no account with that email" to the caller:
     a reset form that says which addresses are registered is a way of
     enumerating customers. The page says the same thing either way. */
  return error ? error.message : null;
}

/**
 * Sets the new password, using the recovery session the email link created.
 *
 * Supabase exchanges the token in the URL for a session before this runs —
 * `detectSessionInUrl` on the client does it — so the user is momentarily
 * signed in purely by virtue of having opened their email. That is the whole
 * authority behind this call, which is why it is the only thing the recovery
 * page lets them do.
 */
export async function completePasswordReset(
  password: string
): Promise<string | null> {
  if (password.length < 8) return "Password must be at least 8 characters";

  const db = requireSupabase();
  const { data } = await db.auth.getSession();
  if (!data.session) {
    return "That reset link has expired. Request a new one and try again.";
  }

  const { error } = await db.auth.updateUser({ password });
  if (error) {
    if (/should be different|same as the old/i.test(error.message))
      return "Choose a password you have not used before.";
    return error.message;
  }
  return null;
}

/** True once the page has a session that came from a recovery link. */
export async function hasRecoverySession(): Promise<boolean> {
  const { data } = await requireSupabase().auth.getSession();
  return Boolean(data.session);
}

/** Fires whenever Supabase signs someone in or out, including in another tab. */
export function onAuthChange(fn: (session: SessionUser | null) => void) {
  const { data } = requireSupabase().auth.onAuthStateChange(() => {
    void currentSession().then(fn);
  });
  return () => data.subscription.unsubscribe();
}
