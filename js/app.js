import { getSettings, getCustomQuotes, swr } from "./store.js";
import { TTL } from "./config.js";
import { configureAuth, isConfigured, currentAccount } from "./auth.js";
import { graph } from "./graph.js";
import { $, esc, isDemo, fmtTime } from "./util.js";
import { ICONS } from "./icons.js";
import { DEMO_ACCOUNT } from "./demo.js";
import { loadPhoto } from "./widgets/photo.js";
import { loadWeather } from "./widgets/weather.js";
import { renderQuote } from "./widgets/quote.js";
import { initLinks } from "./widgets/links.js";
import { initFocus } from "./widgets/focus.js";
import { initTasks } from "./widgets/tasks.js";
import { initCalendar } from "./widgets/calendar.js";
import { initTimer } from "./widgets/timer.js";
import { initBalance } from "./widgets/balance.js";
import { renderWorldClocks } from "./widgets/worldclock.js";
import { initSettings, doSignIn } from "./settings.js";

let name = "";

function startClock(s) {
  const draw = () => {
    const now = new Date();
    const t = fmtTime(now, s.clock24).replace(/\s?[AP]M$/i, "");
    $("clock").textContent = t;
    const h = now.getHours();
    const part = h < 5 ? "evening" : h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
    $("greeting").textContent = `Good ${part}${name ? ", " + name : ""}.`;
    renderWorldClocks(s.worldClocks, s.clock24);
  };
  draw();
  setTimeout(() => { draw(); setInterval(draw, 60e3); }, (60 - new Date().getSeconds()) * 1000);
  return draw;
}

function showConnect(kind, message = "") {
  const el = $("connect");
  document.body.classList.remove("signed-in");
  el.classList.remove("hidden");
  if (kind === "setup") {
    el.innerHTML = `<h2>Connect Microsoft 365</h2><p>Add your app's Client ID and tenant in Settings to bring in your calendar and To Do.</p>` +
      `<button class="btn" data-open-settings>Open settings</button>`;
  } else {
    el.innerHTML = `<h2>${kind === "expired" ? "Session expired" : "Sign in"}</h2>` +
      `<p>${esc(message || "Sign in with your Microsoft 365 account to see today's meetings and tasks.")}</p>` +
      `<button class="btn" id="connectSignIn">Sign in with Microsoft</button>`;
    $("connectSignIn").onclick = doSignIn;
  }
}

async function loadProfileName(s, draw) {
  if (s.displayName) return;
  await swr("profile", TTL.profile, () => graph("GET", "/me?$select=givenName,displayName"), (p) => {
    name = (p && (p.givenName || (p.displayName || "").split(" ")[0])) || name;
    draw();
  }).catch((e) => console.warn("Profile unavailable", e));
}

async function main() {
  $("settingsBtn").innerHTML = ICONS.gear;
  $("linksBtn").innerHTML = ICONS.links + "<span>Links</span>";
  $("drawerSync").innerHTML = ICONS.refresh;
  $("drawerClose").innerHTML = ICONS.x;

  const s = await getSettings();
  configureAuth(s);
  const demo = isDemo();
  const account = demo ? DEMO_ACCOUNT : await currentAccount();
  name = s.displayName || (account && account.name ? account.name.split(" ")[0] : "");
  const draw = startClock(s);

  renderQuote(await getCustomQuotes());
  loadPhoto(s);
  loadWeather(s);
  initLinks();
  initSettings(s);

  if (!demo && !isConfigured()) { showConnect("setup"); initFocus(false); initTimer(s, false); return; }
  if (!account) { showConnect("signin"); initFocus(false); initTimer(s, false); return; }

  document.body.classList.add("signed-in");
  $("acct").textContent = account.username;
  initFocus(true);
  initTimer(s, true);
  initBalance(s, true);
  const results = await Promise.allSettled([initCalendar(s), initTasks(s), loadProfileName(s, draw)]);
  const authErr = results.find((r) => r.status === "rejected" && r.reason && r.reason.name === "AuthRequired");
  if (authErr) showConnect("expired", authErr.reason.message);
}

main().catch((e) => { console.error(e); $("greeting").textContent = "Something went wrong: " + e.message; });
