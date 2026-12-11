// Quick links panel (top-left). Saved in Edge sync storage so both computers share them.

import { getLinks, saveLinks } from "../store.js";
import { $, esc } from "../util.js";
import { ICONS } from "../icons.js";

let links = [];

function normalizeUrl(u) {
  u = u.trim();
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u;
  try { const url = new URL(u); return /^https?:$/.test(url.protocol) ? url.href : null; } catch { return null; }
}

function render() {
  const panel = $("linksPanel");
  panel.innerHTML =
    `<ul class="links">` +
    links.map((l, i) =>
      `<li><a href="${esc(l.url)}"><span class="badge">${esc((l.name || "?").slice(0, 1).toUpperCase())}</span>${esc(l.name)}</a>` +
      `<button class="icon-btn subtle" data-remove="${i}" title="Remove ${esc(l.name)}">${ICONS.x}</button></li>`).join("") +
    `</ul>` +
    `<form id="addLinkForm" class="add-link"><input id="linkName" placeholder="Name" maxlength="40" required>` +
    `<input id="linkUrl" placeholder="URL" required><button type="submit">Add</button></form>`;
  panel.querySelectorAll("[data-remove]").forEach((b) => {
    b.onclick = async () => { links.splice(+b.dataset.remove, 1); await saveLinks(links); render(); };
  });
  $("addLinkForm").onsubmit = async (e) => {
    e.preventDefault();
    const url = normalizeUrl($("linkUrl").value);
    if (!url) { $("linkUrl").focus(); return; }
    links.push({ name: $("linkName").value.trim(), url });
    await saveLinks(links); render();
  };
}

export async function initLinks() {
  links = await getLinks();
  render();
  $("linksBtn").onclick = (e) => { e.stopPropagation(); $("linksPanel").classList.toggle("hidden"); };
  $("linksPanel").addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", () => $("linksPanel").classList.add("hidden"));
}
