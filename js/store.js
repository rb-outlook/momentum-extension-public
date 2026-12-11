// Thin promise wrapper over chrome.storage, with a localStorage fallback so the page can
// also be opened as a plain web page (demo mode / development).

import { DEFAULT_SETTINGS, DEFAULT_LINKS } from "./config.js";

const hasChrome = typeof chrome !== "undefined" && !!(chrome.storage && chrome.storage.local);
// Demo mode keeps everything in memory so fake data never touches your real settings or cache.
const demo = new URLSearchParams(location.search).has("demo");

function memory() {
  const m = new Map();
  return {
    async get(key) { return m.has(key) ? structuredClone(m.get(key)) : undefined; },
    async set(key, value) { m.set(key, structuredClone(value)); },
    async remove(key) { m.delete(key); },
  };
}

function fallback(areaName) {
  const prefix = "mx:" + areaName + ":";
  return {
    async get(key) {
      try { const v = localStorage.getItem(prefix + key); return v == null ? undefined : JSON.parse(v); }
      catch { return undefined; }
    },
    async set(key, value) { try { localStorage.setItem(prefix + key, JSON.stringify(value)); } catch {} },
    async remove(key) { try { localStorage.removeItem(prefix + key); } catch {} },
  };
}

function area(areaName) {
  if (demo) return memory();
  if (!hasChrome) return fallback(areaName);
  const a = chrome.storage[areaName];
  return {
    async get(key) { const r = await a.get(key); return r[key]; },
    async set(key, value) { await a.set({ [key]: value }); },
    async remove(key) { await a.remove(key); },
  };
}

// "sync" follows your Edge profile to your other computer; "local" stays on this device.
export const sync = area("sync");
export const local = area("local");

export async function getSettings() {
  const saved = (await sync.get("settings")) || {};
  return { ...DEFAULT_SETTINGS, ...saved, location: { ...DEFAULT_SETTINGS.location, ...(saved.location || {}) } };
}
export async function saveSettings(patch) {
  const saved = (await sync.get("settings")) || {};
  await sync.set("settings", { ...saved, ...patch });
}

export async function getLinks() { return (await sync.get("links")) || DEFAULT_LINKS; }
export async function saveLinks(links) { await sync.set("links", links); }

export async function getCustomQuotes() { return (await sync.get("customQuotes")) || ""; }
export async function saveCustomQuotes(text) { await sync.set("customQuotes", text); }

// Stale-while-revalidate cache in local storage. Calls render(data) immediately with any
// cached copy, then refreshes in the background if it is older than ttl.
export async function swr(key, ttl, fetcher, render, { force = false } = {}) {
  const k = "cache:" + key;
  const cached = await local.get(k);
  if (cached) render(cached.data, true);
  if (force || !cached || Date.now() - cached.t > ttl) {
    try {
      const data = await fetcher();
      await local.set(k, { t: Date.now(), data });
      render(data, false);
    } catch (e) {
      if (!cached) throw e;
      console.warn("Refresh failed for", key, e);
    }
  }
}
export async function invalidate(key) { await local.remove("cache:" + key); }
