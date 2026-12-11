export const $ = (id) => document.getElementById(id);

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function todayStr(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

export function isDemo() {
  return new URLSearchParams(location.search).has("demo");
}

// Task-title conventions: #tags and !high / !low.
export function parseInput(raw) {
  const tags = []; let priority = null;
  let text = raw.replace(/#([A-Za-z0-9_\-]+)/g, (_, t) => { const g = "#" + t.toLowerCase(); if (!tags.includes(g)) tags.push(g); return ""; });
  text = text.replace(/!(high|med|medium|low)\b/gi, (_, p) => { p = p.toLowerCase(); priority = p === "medium" ? "med" : p; return ""; });
  return { text: text.replace(/\s{2,}/g, " ").trim(), tags, priority };
}
export function splitTitle(title) {
  const tags = [];
  const clean = (title || "").replace(/#([A-Za-z0-9_\-]+)/g, (_, t) => { const g = "#" + t.toLowerCase(); if (!tags.includes(g)) tags.push(g); return ""; });
  return { text: clean.replace(/\s{2,}/g, " ").trim(), tags };
}
export function prioToImp(p) { return p === "high" ? "high" : p === "low" ? "low" : "normal"; }
export function buildTitle(text, tags) { return (text + " " + tags.join(" ")).trim(); }
export function dueBody(dateStr) { return { dateTime: dateStr + "T00:00:00.0000000", timeZone: "UTC" }; }

// Graph returns UTC date-times without a "Z" when no Prefer timezone header is sent.
export function graphDate(dt) {
  if (!dt) return null;
  const s = dt.dateTime.replace(/\.\d+$/, "");
  return new Date(dt.timeZone === "UTC" || !dt.timeZone ? s + "Z" : s);
}

export function fmtTime(d, clock24) {
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: !clock24 });
}

export function fmtDuration(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return m + " min";
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} hr ${r} min` : `${h} hr`;
}

export function toast(msg, kind = "", action = null) {
  const el = $("toast");
  if (!el) return;
  el.innerHTML = esc(msg) + (action ? ` <button class="toast-btn">${esc(action.label)}</button>` : "");
  el.className = "toast show " + kind + (action ? " has-action" : "");
  if (action) el.querySelector(".toast-btn").onclick = () => { el.className = "toast"; action.fn(); };
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.className = "toast"; }, action ? 7000 : 4000);
}
