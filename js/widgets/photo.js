// Daily background photo from Unsplash. One API call per day (cached), plus the "download"
// ping and photographer credit that Unsplash's API guidelines require.

import { local } from "../store.js";
import { $, esc, todayStr, isDemo } from "../util.js";
import { ICONS } from "../icons.js";

const UTM = "utm_source=momentum_extension&utm_medium=referral";

async function fetchPhoto(s) {
  const q = new URLSearchParams({
    client_id: s.unsplashKey,
    orientation: "landscape",
    content_filter: "high",
    query: s.photoQuery || "landscape",
  });
  const r = await fetch("https://api.unsplash.com/photos/random?" + q);
  if (!r.ok) throw new Error(r.status === 401 ? "Unsplash key was rejected" : `Unsplash error ${r.status}`);
  const p = await r.json();
  const width = Math.min(3840, Math.round(screen.width * (window.devicePixelRatio || 1)));
  const photo = {
    date: todayStr(),
    query: s.photoQuery,
    url: `${p.urls.raw}&w=${width}&q=80&fm=jpg&fit=max`,
    color: p.color || "#111",
    author: p.user.name,
    authorUrl: p.user.links.html,
    photoUrl: p.links.html,
    location: (p.location && p.location.name) || "",
  };
  fetch(`${p.links.download_location}${p.links.download_location.includes("?") ? "&" : "?"}client_id=${encodeURIComponent(s.unsplashKey)}`).catch(() => {});
  await local.set("photo", photo);
  return photo;
}

function show(p, s) {
  const bg = $("bg");
  document.body.style.setProperty("--photo-color", p.color);
  const img = new Image();
  img.onload = () => {
    bg.style.backgroundImage = `url("${p.url}")`;
    bg.classList.add("loaded");
    document.body.classList.remove("no-photo");
  };
  img.src = p.url;
  $("credit").innerHTML =
    (p.location ? `<span class="loc">${esc(p.location)}</span>` : "") +
    `<span>Photo by <a href="${esc(p.authorUrl)}?${UTM}" target="_blank" rel="noopener">${esc(p.author)}</a> on ` +
    `<a href="https://unsplash.com/?${UTM}" target="_blank" rel="noopener">Unsplash</a></span>` +
    `<button class="icon-btn" id="newPhotoBtn" title="New photo">${ICONS.refresh}</button>`;
  $("newPhotoBtn").onclick = () => loadPhoto(s, { fresh: true });
}

export async function loadPhoto(s, { fresh = false } = {}) {
  if (isDemo() || !s.unsplashKey) {
    document.body.classList.add("no-photo");
    $("credit").innerHTML = isDemo() ? "" : `<button class="linkish" data-open-settings>Add an Unsplash key for daily photos</button>`;
    return;
  }
  let photo = await local.get("photo");
  if (photo) show(photo, s); // paint yesterday's/cached photo instantly while a new one loads
  if (fresh || !photo || photo.date !== todayStr() || photo.query !== s.photoQuery) {
    try { show(await fetchPhoto(s), s); }
    catch (e) {
      console.warn(e);
      if (!photo) { document.body.classList.add("no-photo"); $("credit").textContent = e.message; }
    }
  }
}
