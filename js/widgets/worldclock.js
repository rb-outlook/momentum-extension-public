// World clocks across the top of the page. Cities are set in Settings, one per line:
//   London = Europe/London
// Times outside 7am-9pm show dimmed so you can see at a glance who's asleep.

import { $, esc } from "../util.js";

export function parseClocks(text) {
  const ok = [], bad = [];
  (text || "").split("\n").map((l) => l.trim()).filter(Boolean).forEach((line) => {
    const [name, tz] = line.includes("=") ? line.split("=").map((x) => x.trim()) : [line.split("/").pop().replace(/_/g, " "), line];
    try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); ok.push({ name: name || tz, tz }); }
    catch { bad.push(line); }
  });
  return { ok, bad };
}

export function clocksToText(clocks) {
  return (clocks || []).map((c) => `${c.name} = ${c.tz}`).join("\n");
}

function partsIn(tz, now) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "numeric", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: +p.hour };
}

export function renderWorldClocks(clocks, clock24) {
  const el = $("worldClocks");
  if (!el) return;
  if (!clocks || !clocks.length) { el.innerHTML = ""; return; }
  const now = new Date();
  const here = partsIn(Intl.DateTimeFormat().resolvedOptions().timeZone, now).date;
  el.innerHTML = clocks.map((c) => {
    const p = partsIn(c.tz, now);
    const time = now.toLocaleTimeString([], { timeZone: c.tz, hour: "numeric", minute: "2-digit", hour12: !clock24 });
    const dayDiff = p.date > here ? "+1" : p.date < here ? "−1" : "";
    const night = p.hour < 7 || p.hour >= 21;
    return `<div class="wc${night ? " night" : ""}" title="${esc(c.tz)}">` +
      `<span class="wc-time">${esc(time)}${dayDiff ? `<sup>${dayDiff}</sup>` : ""}</span>` +
      `<span class="wc-name">${esc(c.name)}</span></div>`;
  }).join("");
}
