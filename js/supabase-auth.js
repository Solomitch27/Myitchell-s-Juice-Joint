/* Supabase email/password authentication for the MJJ static frontend.
   Publishable key only. Never place a service-role/secret key in this file. */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";

const CONFIG = Object.freeze({
  url: "https://uutytiojwvehxgtzbujh.supabase.co",
  publishableKey: "sb_publishable_t89fQUNvkIsRnBf2X8ZeyA_8zRi6SlM"
});

const supabase = createClient(CONFIG.url, CONFIG.publishableKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: "pkce"
  }
});

const cleanEmail = value => String(value || "").trim().toLowerCase();
const cleanTag = value => String(value || "").trim();
const validTag = value => /^[A-Za-z0-9_]{3,20}$/.test(value);
const validPassword = value => typeof value === "string" && value.length >= 10;
const appRedirectUrl = () => new URL("./", window.location.href).toString();

function assertCredentials(email, password) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (!validPassword(password)) throw new Error("Password must be at least 10 characters.");
}

async function getAccount() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const [{ data: profile, error: profileError }, { data: wallet, error: walletError }] = await Promise.all([
    supabase.from("player_profiles").select("user_id,username,display_name,avatar_url").eq("user_id", user.id).single(),
    supabase.from("player_wallets").select("balance,vault_balance,currency_code").eq("user_id", user.id).single()
  ]);
  if (profileError) throw profileError;
  if (walletError) throw walletError;

  return {
    id: user.id,
    email: user.email,
    gamerTag: profile.username,
    displayName: profile.display_name,
    wallet
  };
}

const api = Object.freeze({
  client: supabase,

  async signUp({ email, password, gamerTag }) {
    email = cleanEmail(email);
    gamerTag = cleanTag(gamerTag);
    assertCredentials(email, password);
    if (!validTag(gamerTag)) throw new Error("Gamer Tag must be 3–20 letters, numbers, or underscores.");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: appRedirectUrl(),
        data: { gamer_tag: gamerTag, display_name: gamerTag }
      }
    });
    if (error) throw error;
    return {
      user: data.user,
      session: data.session,
      needsEmailConfirmation: !data.session
    };
  },

  async signIn({ email, password }) {
    email = cleanEmail(email);
    assertCredentials(email, password);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return { user: data.user, session: data.session, account: await getAccount() };
  },

  async signOut() {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;
    return true;
  },

  async sendPasswordReset(email) {
    email = cleanEmail(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/"
    });
    if (error) throw error;
    return true;
  },

  async updatePassword(newPassword) {
    if (!validPassword(newPassword)) throw new Error("Password must be at least 10 characters.");
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return data.user;
  },

  async getSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  getAccount,
  onAuthStateChange(callback) {
    const { data } = supabase.auth.onAuthStateChange((event, session) => callback(event, session));
    return () => data.subscription.unsubscribe();
  }
});

window.JJ_AUTH = api;
window.dispatchEvent(new Event("jj:authReady"));
export { api as JJ_AUTH, supabase };
