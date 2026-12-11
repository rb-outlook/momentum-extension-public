// Balance mode: outside your Outlook working hours, work widgets (calendar, tasks, timer)
// are hidden. Working hours are read as local time on this computer.

import { graph } from "../graph.js";
import { swr } from "../store.js";
import { TTL } from "../config.js";
import { $ } from "../util.js";

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
let hours = null;

function toMinutes(t) { const [h, m] = (t || "0:0").split(":").map(Number); return h * 60 + m; }

function isWorkTime(now = new Date()) {
  if (!hours) return true;
  const days = (hours.daysOfWeek || []).map((d) => d.toLowerCase());
  if (!days.includes(DAYS[now.getDay()])) return false;
  const m = now.getHours() * 60 + now.getMinutes();
  return m >= toMinutes(hours.startTime) && m < toMinutes(hours.endTime);
}

function apply(enabled) {
  const override = sessionStorage.getItem("showWorkAnyway") === "1";
  const off = enabled && !isWorkTime();
  document.body.classList.toggle("off-hours", off && !override);
  const btn = $("offHoursBtn");
  btn.classList.toggle("hidden", !off);
  btn.textContent = override ? "Hide work" : "Off hours · Show work";
}

export async function initBalance(s, signedIn) {
  const btn = $("offHoursBtn");
  btn.onclick = () => {
    sessionStorage.setItem("showWorkAnyway", sessionStorage.getItem("showWorkAnyway") === "1" ? "0" : "1");
    apply(s.balanceMode);
  };
  if (!s.balanceMode || !signedIn) { apply(false); return; }
  try {
    await swr("workingHours", TTL.workingHours, async () => {
      const d = await graph("GET", "/me/mailboxSettings/workingHours");
      return d && (d.workingHours || d);
    }, (h) => { hours = h; apply(true); });
  } catch (e) { console.warn("Working hours unavailable", e); apply(false); }
  setInterval(() => apply(s.balanceMode), 60e3);
}
