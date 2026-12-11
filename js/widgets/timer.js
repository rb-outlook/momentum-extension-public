// Focus timer. While it runs, Teams shows Do Not Disturb (it expires on its own when the
// timer ends, even if every tab is closed). The background worker pops a notification at the end.
// Timer state is in local storage, so every open tab shows the same countdown.

import { local } from "../store.js";
import { graph } from "../graph.js";
import { $, esc, toast } from "../util.js";
import { currentFocusText } from "./focus.js";

const KEY = "timer";
const PRESETS = [25, 50, 90];
let settings, signedIn = false, tick = null, chosen = 25;
const hasChrome = typeof chrome !== "undefined" && !!chrome.storage && !new URLSearchParams(location.search).has("demo");

function mmss(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(sec).padStart(2, "0");
}

async function setDnd(minutes) {
  if (!signedIn || !settings.teamsDnd) return false;
  try {
    await graph("POST", "/me/presence/setUserPreferredPresence", {
      availability: "DoNotDisturb", activity: "DoNotDisturb", expirationDuration: `PT${minutes}M`,
    });
    return true;
  } catch (e) { toast("Timer started, but Teams status didn't change: " + e.message, "err"); return false; }
}
async function clearDnd() {
  try { await graph("POST", "/me/presence/clearUserPreferredPresence", {}); }
  catch (e) { toast("Couldn't reset Teams status: " + e.message, "err"); }
}

async function start(minutes) {
  const label = await currentFocusText();
  const endsAt = Date.now() + minutes * 60e3;
  const state = { endsAt, minutes, label, dnd: false };
  await local.set(KEY, state);
  if (hasChrome && chrome.alarms) chrome.alarms.create("focus-timer", { when: endsAt });
  render(state);
  state.dnd = await setDnd(minutes);
  await local.set(KEY, state);
  render(state);
}

async function stop(state) {
  await local.remove(KEY);
  if (hasChrome && chrome.alarms) chrome.alarms.clear("focus-timer");
  if (state && state.dnd && state.endsAt > Date.now()) await clearDnd();
  render(null);
}

function render(state) {
  const el = $("timer");
  clearInterval(tick);
  if (!state) {
    el.innerHTML =
      `<div class="presets">` + PRESETS.map((m) =>
        `<button class="preset${m === chosen ? " on" : ""}" data-min="${m}">${m}<small>min</small></button>`).join("") + `</div>` +
      `<button class="start" id="timerStart">Start focus</button>` +
      `<div class="hint">${signedIn && settings.teamsDnd ? "Teams goes to Do Not Disturb while it runs" : signedIn ? "Teams status is left alone (see Settings)" : "Sign in to set Teams to Do Not Disturb"}</div>`;
    el.querySelectorAll("[data-min]").forEach((b) => { b.onclick = () => { chosen = +b.dataset.min; render(null); }; });
    $("timerStart").onclick = () => start(chosen);
    return;
  }
  const left = state.endsAt - Date.now();
  if (left <= 0) {
    el.innerHTML =
      `<div class="t-done">Session complete</div>` +
      `<div class="hint">${state.minutes} minutes${state.label ? " on " + esc(state.label) : ""}. Take a breath.</div>` +
      `<button class="start" id="timerAgain">Done</button>`;
    $("timerAgain").onclick = () => stop(null);
    return;
  }
  el.innerHTML =
    `<div class="countdown" id="countdown">${mmss(left)}</div>` +
    (state.label ? `<div class="t-label">${esc(state.label)}</div>` : "") +
    `<div class="hint">${state.dnd ? "Teams: Do Not Disturb" : "&nbsp;"}</div>` +
    `<button class="stop" id="timerStop">Stop</button>`;
  $("timerStop").onclick = () => stop(state);
  tick = setInterval(() => {
    const l = state.endsAt - Date.now();
    if (l <= 0) { render(state); return; }
    const c = $("countdown"); if (c) c.textContent = mmss(l);
  }, 1000);
}

export async function initTimer(s, isSignedIn) {
  settings = s; signedIn = isSignedIn;
  chosen = PRESETS.includes(+s.focusMinutes) ? +s.focusMinutes : 25;
  render((await local.get(KEY)) || null);
  if (hasChrome && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[KEY]) render(changes[KEY].newValue || null);
    });
  }
}
