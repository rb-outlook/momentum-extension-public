// Microsoft sign-in for a browser extension: OAuth 2.0 authorization code + PKCE.
//
// The sign-in window is Edge's own extension login window (chrome.identity.launchWebAuthFlow),
// which returns to https://<extension-id>.chromiumapp.org/. That address is registered in Entra
// as a "Single-page application" redirect URI, so no client secret is involved.
//
// Tokens live in chrome.storage.local on this device only. Microsoft caps refresh tokens for
// this kind of app at 24 hours, so after that we try a silent re-sign-in (prompt=none) using
// your existing Microsoft session; only if that fails do you see a "Sign in" button.

import { SCOPES } from "./config.js";
import { local } from "./store.js";

const TOKEN_KEY = "auth";
const SILENT_FAIL_KEY = "authSilentFailedAt";
let cfg = { clientId: "", tenantId: "" };
let inflight = null;

export class AuthRequired extends Error {
  constructor(msg = "Sign-in required") { super(msg); this.name = "AuthRequired"; }
}

export function configureAuth({ clientId, tenantId }) { cfg = { clientId, tenantId }; }
export function isConfigured() { return !!(cfg.clientId && cfg.tenantId); }

export function redirectUri() {
  try { return chrome.identity.getRedirectURL(); } catch { return "(open as an installed extension to see this)"; }
}

const authBase = () => `https://login.microsoftonline.com/${encodeURIComponent(cfg.tenantId)}/oauth2/v2.0`;

function b64url(bytes) {
  let s = ""; bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function pkcePair() {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return { verifier, challenge: b64url(new Uint8Array(digest)) };
}
function decodeIdToken(idToken) {
  try {
    const p = idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(atob(p).split("").map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join(""));
    const c = JSON.parse(json);
    return { name: c.name || "", username: c.preferred_username || c.upn || "", oid: c.oid || "" };
  } catch { return null; }
}

function launch(url, interactive) {
  return new Promise((resolve, reject) => {
    const opts = { url, interactive };
    if (!interactive) { opts.abortOnLoadForNonInteractive = false; opts.timeoutMsForNonInteractive = 8000; }
    const done = (resp) => {
      const err = chrome.runtime.lastError;
      if (err || !resp) reject(new Error((err && err.message) || "Sign-in was cancelled"));
      else resolve(resp);
    };
    try { chrome.identity.launchWebAuthFlow(opts, done); }
    catch { chrome.identity.launchWebAuthFlow({ url, interactive }, done); } // older browsers
  });
}

async function redeem(params, prev) {
  const body = new URLSearchParams({ client_id: cfg.clientId, scope: SCOPES.join(" "), ...params });
  const r = await fetch(`${authBase()}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error_description || data.error || `Token request failed (${r.status})`);
  const tok = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in || 3600) - 120) * 1000,
    refreshToken: data.refresh_token || (prev && prev.refreshToken) || null,
    account: (data.id_token && decodeIdToken(data.id_token)) || (prev && prev.account) || null,
  };
  await local.set(TOKEN_KEY, tok);
  await local.remove(SILENT_FAIL_KEY);
  return tok;
}

async function authorize(interactive, loginHint) {
  if (!isConfigured()) throw new AuthRequired("Add your Client ID in Settings first");
  const { verifier, challenge } = await pkcePair();
  const state = b64url(crypto.getRandomValues(new Uint8Array(16)));
  const redirect = redirectUri();
  const q = new URLSearchParams({
    client_id: cfg.clientId,
    response_type: "code",
    redirect_uri: redirect,
    response_mode: "query",
    scope: SCOPES.join(" "),
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: interactive ? "select_account" : "none",
  });
  if (loginHint) q.set("login_hint", loginHint);
  const resp = new URL(await launch(`${authBase()}/authorize?${q}`, interactive));
  const p = resp.searchParams;
  if (p.get("error")) throw new Error(p.get("error_description") || p.get("error"));
  if (p.get("state") !== state) throw new Error("Sign-in response did not match the request");
  return redeem({ grant_type: "authorization_code", code: p.get("code"), code_verifier: verifier, redirect_uri: redirect }, null);
}

async function obtainToken() {
  const tok = await local.get(TOKEN_KEY);
  if (tok && tok.accessToken && tok.expiresAt > Date.now()) return tok.accessToken;

  if (tok && tok.refreshToken) {
    try { return (await redeem({ grant_type: "refresh_token", refresh_token: tok.refreshToken }, tok)).accessToken; }
    catch (e) { console.info("Refresh token no longer valid:", e.message); }
  }
  if (tok && tok.account) {
    // Don't retry a failed silent sign-in on every new tab; wait 10 minutes.
    const failedAt = await local.get(SILENT_FAIL_KEY);
    if (!failedAt || Date.now() - failedAt > 10 * 60e3) {
      try { return (await authorize(false, tok.account.username)).accessToken; }
      catch (e) { console.info("Silent sign-in failed:", e.message); await local.set(SILENT_FAIL_KEY, Date.now()); }
    }
    throw new AuthRequired("Your Microsoft session expired. Sign in again.");
  }
  throw new AuthRequired();
}

export function getAccessToken() {
  if (!inflight) inflight = obtainToken().finally(() => { inflight = null; });
  return inflight;
}

export async function expireAccessToken() {
  const tok = await local.get(TOKEN_KEY);
  if (tok) { tok.expiresAt = 0; await local.set(TOKEN_KEY, tok); }
}

export async function signIn() {
  const tok = await authorize(true);
  return tok.account;
}

export async function signOut() {
  await local.remove(TOKEN_KEY);
}

export async function currentAccount() {
  const tok = await local.get(TOKEN_KEY);
  return (tok && tok.account) || null;
}
