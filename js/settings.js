// Settings dialog. Everything saves to Edge sync storage, so your other computer picks it up.

import { saveSettings, getCustomQuotes, saveCustomQuotes, local } from "./store.js";
import { redirectUri, signIn, signOut, currentAccount, configureAuth } from "./auth.js";
import { getLists } from "./todo.js";
import { $, esc, toast } from "./util.js";
import { parseClocks, clocksToText } from "./widgets/worldclock.js";

function field(id, label, value, { type = "text", hint = "", attrs = "" } = {}) {
  return `<label class="field"><span>${label}</span>` +
    `<input id="${id}" type="${type}" value="${esc(value)}" ${attrs}>` +
    (hint ? `<small>${hint}</small>` : "") + `</label>`;
}
function check(id, label, on, hint = "") {
  return `<label class="check"><input id="${id}" type="checkbox"${on ? " checked" : ""}><span>${label}${hint ? `<small>${hint}</small>` : ""}</span></label>`;
}

async function render(s) {
  const account = await currentAccount();
  const quotes = await getCustomQuotes();
  let listsHtml = `<p class="muted">Sign in to choose lists. Until then your default list is used.</p>`;
  if (account && s.clientId) {
    try {
      const lists = await getLists();
      listsHtml = lists.map((l) =>
        `<label class="check"><input type="checkbox" name="taskList" value="${esc(l.id)}"${(s.taskListIds || []).includes(l.id) ? " checked" : ""}><span>${esc(l.displayName)}${l.wellknownListName === "defaultList" ? " <small>(default)</small>" : ""}</span></label>`).join("") +
        `<small class="muted">None ticked = default list only.</small>`;
    } catch (e) { listsHtml = `<p class="muted">Couldn't load lists: ${esc(e.message)}</p>`; }
  }

  $("settingsBody").innerHTML = `
    <section>
      <h3>Microsoft 365 connection</h3>
      <div class="acct-row">${account
        ? `Signed in as <b>${esc(account.username)}</b> <button type="button" class="btn ghost" id="sSignOut">Sign out</button>`
        : `Not signed in <button type="button" class="btn" id="sSignIn"${s.clientId ? "" : " disabled"}>Sign in</button>`}</div>
      ${field("sClientId", "Application (client) ID", s.clientId, { hint: "From Entra ID, App registrations, your app, Overview.", attrs: 'spellcheck="false" autocomplete="off"' })}
      ${field("sTenantId", "Tenant", s.tenantId, { attrs: 'spellcheck="false"' })}
      <div class="copy-row"><span>Redirect URI to register (Authentication → Single-page application)</span>
        <code id="sRedirect">${esc(redirectUri())}</code><button type="button" class="btn ghost" id="sCopy">Copy</button></div>
    </section>
    <section>
      <h3>Tasks</h3>
      <div class="lists">${listsHtml}</div>
      <label class="field"><span>Tasks shown on the card</span>
        <select id="sTasksShown">${[3, 5, 7].map((n) => `<option value="${n}"${+s.tasksShown === n ? " selected" : ""}>${n}</option>`).join("")}</select>
        <small>Press T on the new tab for the full list.</small></label>
      ${field("sMasterUrl", "Task page address (optional)", s.masterListUrl, { type: "url", hint: "Linked from the task drawer. Leave blank to open To Do." })}
    </section>
    <section>
      <h3>Focus &amp; balance</h3>
      ${field("sFocusMin", "Default focus timer (minutes)", s.focusMinutes, { type: "number", attrs: 'min="5" max="180" step="5"' })}
      ${check("sDnd", "Set Teams to Do Not Disturb during focus", s.teamsDnd)}
      ${check("sBalance", "Balance mode", s.balanceMode, "Hide calendar, tasks and timer outside your Outlook working hours.")}
    </section>
    <section>
      <h3>Look &amp; feel</h3>
      ${field("sName", "Name in greeting", s.displayName, { hint: "Blank = your first name from Microsoft 365." })}
      ${check("sClock24", "24-hour clock", s.clock24)}
      ${field("sUnsplash", "Unsplash Access Key", s.unsplashKey, { hint: "Free at unsplash.com/developers → New Application. Blank = no photos.", attrs: 'spellcheck="false" autocomplete="off"' })}
      ${field("sPhotoQuery", "Photo theme", s.photoQuery, { hint: "e.g. “landscape nature”, “mountains”, “architecture”." })}
      <label class="field"><span>Your quotes (optional)</span>
        <textarea id="sQuotes" rows="4" placeholder="One per line: Quote text - Author">${esc(quotes)}</textarea>
        <small>Replaces the built-in quotes when filled in.</small></label>
    </section>
    <section>
      <h3>World clocks</h3>
      <label class="field"><span>One per line: Name = time zone</span>
        <textarea id="sClocks" rows="3" spellcheck="false" placeholder="London = Europe/London">${esc(clocksToText(s.worldClocks))}</textarea>
        <small>Time zones use the standard names, e.g. America/Los_Angeles, Europe/Paris, Asia/Tokyo, Asia/Dubai, Australia/Sydney. Leave empty to hide.</small></label>
    </section>
    <section>
      <h3>Weather location</h3>
      <div class="grid3">
        ${field("sLocName", "Name", s.location.name)}
        ${field("sLat", "Latitude", s.location.lat, { type: "number", attrs: 'step="0.0001"' })}
        ${field("sLon", "Longitude", s.location.lon, { type: "number", attrs: 'step="0.0001"' })}
      </div>
    </section>`;

  $("sCopy").onclick = async () => {
    try { await navigator.clipboard.writeText($("sRedirect").textContent); toast("Copied", "ok"); } catch { toast("Copy failed", "err"); }
  };
  if ($("sSignOut")) $("sSignOut").onclick = async () => { await signOut(); location.reload(); };
  const signInBtn = $("sSignIn");
  if (signInBtn) {
    $("sClientId").addEventListener("input", () => { signInBtn.disabled = !$("sClientId").value.trim(); });
    signInBtn.onclick = async () => {
      const saved = await collectAndSave(s, false);
      if (!saved) return;
      configureAuth({ clientId: saved.clientId, tenantId: saved.tenantId });
      doSignIn();
    };
  }
}

async function collectAndSave(s, reload = true) {
  const num = (id, d) => { const v = parseFloat($(id).value); return Number.isFinite(v) ? v : d; };
  const lists = Array.from(document.querySelectorAll('input[name="taskList"]:checked')).map((i) => i.value);
  const patch = {
    clientId: $("sClientId").value.trim(),
    tenantId: $("sTenantId").value.trim(),
    masterListUrl: $("sMasterUrl").value.trim(),
    tasksShown: parseInt($("sTasksShown").value, 10) || 3,
    focusMinutes: Math.min(180, Math.max(5, num("sFocusMin", 25))),
    teamsDnd: $("sDnd").checked,
    balanceMode: $("sBalance").checked,
    displayName: $("sName").value.trim(),
    clock24: $("sClock24").checked,
    unsplashKey: $("sUnsplash").value.trim(),
    photoQuery: $("sPhotoQuery").value.trim() || "landscape nature",
    location: { name: $("sLocName").value.trim() || s.location.name, lat: num("sLat", s.location.lat), lon: num("sLon", s.location.lon), tz: "auto" },
  };
  const clocks = parseClocks($("sClocks").value);
  if (clocks.bad.length) { toast("Unknown time zone: " + clocks.bad.join(", "), "err"); $("sClocks").focus(); return null; }
  patch.worldClocks = clocks.ok;
  if (document.querySelector('input[name="taskList"]')) patch.taskListIds = lists;
  if (patch.location.lat === s.location.lat && patch.location.lon === s.location.lon) patch.location.tz = s.location.tz;
  if (patch.unsplashKey !== s.unsplashKey || patch.photoQuery !== s.photoQuery) await local.remove("photo");
  await saveSettings(patch);
  await saveCustomQuotes($("sQuotes").value.trim());
  if (reload) location.reload();
  return patch;
}

export async function doSignIn() {
  try {
    await signIn();
    location.reload();
  } catch (e) { toast("Sign-in failed: " + e.message, "err"); }
}

export function initSettings(s) {
  const dlg = $("settings");
  const open = async () => { await render(s); dlg.showModal(); };
  $("settingsBtn").onclick = open;
  document.addEventListener("click", (e) => { if (e.target.closest("[data-open-settings]")) { e.preventDefault(); open(); } });
  $("settingsSave").onclick = (e) => { e.preventDefault(); collectAndSave(s); };
  $("settingsCancel").onclick = (e) => { e.preventDefault(); dlg.close(); };
  return open;
}
