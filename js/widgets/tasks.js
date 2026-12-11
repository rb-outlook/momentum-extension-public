// Microsoft To Do on the new tab:
//  • the "Top tasks" card (most urgent N, hover for Today / Tomorrow / Edit)
//  • a full task drawer (press T): every open task, tag filters, edit in place,
//    quick due dates, delete, sync
// Title conventions: #tags live in the title, !high / !low set priority.

import { loadOpenTasks, rankTasks, patchTask, createTask, deleteTask, selectedListIds, getLists, cacheTasks, mapTask } from "../todo.js";
import { sync } from "../store.js";
import { $, esc, todayStr, parseInput, prioToImp, buildTitle, dueBody, toast } from "../util.js";
import { ICONS } from "../icons.js";

let settings;
let all = [];            // open tasks across the selected lists
let listNames = {};      // listId -> display name
let multiList = false;
let filter = "all";      // "all" | "overdue" | "today" | "#tag"
let editingId = null;
let drawerOpen = false;

// ---------- helpers ----------
function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return todayStr(d); }
function nextMonday() { const d = new Date(); d.setDate(d.getDate() + (((8 - d.getDay()) % 7) || 7)); return todayStr(d); }
const WHEN = { today: () => todayStr(), tomorrow: () => addDays(1), nextweek: nextMonday, clear: () => null };

function dueLabel(due) {
  if (!due) return "";
  const t = todayStr();
  if (due < t) return `<span class="due overdue">Overdue</span>`;
  if (due === t) return `<span class="due today">Today</span>`;
  if (due === addDays(1)) return `<span class="due">Tomorrow</span>`;
  const [y, m, d] = due.split("-").map(Number);
  return `<span class="due">${new Date(y, m - 1, d).toLocaleDateString([], { month: "short", day: "numeric" })}</span>`;
}
function countsHtml() {
  const t = todayStr();
  const over = all.filter((x) => x.due && x.due < t).length;
  const today = all.filter((x) => x.due === t).length;
  return [over && `<span class="c-over">${over} overdue</span>`, today && `<span class="c-today">${today} due today</span>`]
    .filter(Boolean).join('<span class="sep">·</span>');
}
async function focusTaskId() {
  const f = await sync.get("focus");
  return f && f.date === todayStr() ? f.taskId : null;
}
const find = (id) => all.find((t) => t.id === id);
const persist = () => cacheTasks(settings, all);
const tagsHtml = (t) => t.tags.map((g) => ` <span class="tag">${esc(g)}</span>`).join("");

// ---------- mutations ----------
async function update(id, body, optimistic) {
  const t = find(id);
  if (!t) return false;
  const before = { ...t };
  Object.assign(t, optimistic);
  renderAll();
  try {
    const res = await patchTask(t.listId, id, body);
    if (res) Object.assign(t, mapTask(res, t.listId));
    await persist();
    renderAll();
    return true;
  } catch (e) {
    Object.assign(t, before);
    renderAll();
    toast("Couldn't update task: " + e.message, "err");
    return false;
  }
}

function setDue(id, when) {
  const date = WHEN[when]();
  return update(id, { dueDateTime: date ? dueBody(date) : null }, { due: date });
}

async function complete(id) {
  const t = find(id);
  if (!t) return;
  const idx = all.indexOf(t);
  document.querySelectorAll(`[data-row="${CSS.escape(id)}"]`).forEach((r) => r.classList.add("completing"));
  try { await patchTask(t.listId, id, { status: "completed" }); }
  catch (e) {
    document.querySelectorAll(`[data-row="${CSS.escape(id)}"]`).forEach((r) => r.classList.remove("completing"));
    toast("Couldn't complete task: " + e.message, "err");
    return;
  }
  await new Promise((r) => setTimeout(r, 300));
  all = all.filter((x) => x !== t);
  await persist();
  renderAll();
  document.dispatchEvent(new CustomEvent("task-status", { detail: { id, done: true } }));
  toast(`Completed “${t.text}”`, "ok", {
    label: "Undo",
    fn: async () => {
      try {
        await patchTask(t.listId, id, { status: "notStarted" });
        all.splice(Math.min(idx, all.length), 0, t);
        await persist();
        renderAll();
        document.dispatchEvent(new CustomEvent("task-status", { detail: { id, done: false } }));
      } catch (e) { toast("Undo failed: " + e.message, "err"); }
    },
  });
}

async function remove(id) {
  const t = find(id);
  if (!t) return;
  if (!confirm(`Delete this task?\n\n${t.text}\n\nThis removes it from Microsoft To Do.`)) return;
  try {
    await deleteTask(t.listId, id);
    all = all.filter((x) => x !== t);
    if (editingId === id) editingId = null;
    await persist();
    renderAll();
    toast("Task deleted", "ok");
  } catch (e) { toast("Couldn't delete task: " + e.message, "err"); }
}

async function saveEdit(id) {
  const row = document.querySelector(`#drawerList [data-row="${CSS.escape(id)}"]`);
  if (!row) return;
  const p = parseInput(row.querySelector(".e-text").value.trim());
  const due = row.querySelector(".e-date").value || null;
  const prio = row.querySelector(".e-prio").value;
  const title = buildTitle(p.text, p.tags) || "(untitled)";
  editingId = null;
  await update(id,
    { title, importance: prioToImp(prio), dueDateTime: due ? dueBody(due) : null },
    { title, text: p.text || "(untitled)", tags: p.tags, due, importance: prioToImp(prio) });
}

async function add(input, dueInput) {
  const raw = input.value.trim();
  if (!raw) { input.focus(); return; }
  const p = parseInput(raw);
  const [listId] = await selectedListIds(settings);
  if (!listId) { toast("No To Do list found", "err"); return; }
  const body = { title: buildTitle(p.text, p.tags), importance: prioToImp(p.priority) };
  const due = dueInput && dueInput.value;
  if (due) body.dueDateTime = dueBody(due);
  input.disabled = true;
  try {
    all.push(await createTask(listId, body));
    await persist();
    input.value = "";
    if (dueInput) dueInput.value = "";
    renderAll();
    toast("Added to " + (listNames[listId] || "To Do"), "ok");
  } catch (e) { toast("Couldn't add task: " + e.message, "err"); }
  input.disabled = false;
  input.focus();
}

// ---------- the card ----------
async function renderCard() {
  const el = $("tasks");
  const n = settings.tasksShown || 3;
  const focusId = await focusTaskId();
  const open = rankTasks(all.filter((t) => t.id !== focusId));
  $("taskCounts").innerHTML = countsHtml();
  el.innerHTML =
    (open.length
      ? `<ul class="tasklist">` + open.slice(0, n).map((t) =>
          `<li class="task${t.importance === "high" ? " high" : ""}" data-row="${esc(t.id)}">` +
          `<button class="chk" data-act="done" data-id="${esc(t.id)}" title="Mark complete">${ICONS.check}</button>` +
          `<span class="t-text">${esc(t.text)}${tagsHtml(t)}</span>${dueLabel(t.due)}` +
          `<span class="row-actions">` +
          `<button data-act="today" data-id="${esc(t.id)}" title="Due today">Today</button>` +
          `<button data-act="tomorrow" data-id="${esc(t.id)}" title="Due tomorrow">Tmrw</button>` +
          `<button data-act="open-edit" data-id="${esc(t.id)}" title="Edit">${ICONS.pencil}</button>` +
          `</span></li>`).join("") + `</ul>`
      : `<p class="empty">Nothing open. Enjoy the clear runway.</p>`) +
    `<form class="quick-add" data-form="card"><input placeholder="Add a task  (#tag !high)" autocomplete="off" maxlength="255"></form>` +
    `<button class="more linkish" data-act="open">${open.length > n ? `+${open.length - n} more · ` : ""}View all tasks <kbd>T</kbd></button>`;
}

// ---------- the drawer ----------
function matches(t) {
  const today = todayStr();
  if (filter === "all") return true;
  if (filter === "overdue") return t.due && t.due < today;
  if (filter === "today") return t.due === today;
  return t.tags.includes(filter);
}

function renderFilters() {
  const today = todayStr();
  const tagCounts = {};
  all.forEach((t) => t.tags.forEach((g) => { tagCounts[g] = (tagCounts[g] || 0) + 1; }));
  const chips = [["all", "All", all.length]];
  const over = all.filter((t) => t.due && t.due < today).length;
  const tod = all.filter((t) => t.due === today).length;
  if (over) chips.push(["overdue", "Overdue", over]);
  if (tod) chips.push(["today", "Today", tod]);
  Object.entries(tagCounts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).forEach(([g, c]) => chips.push([g, g, c]));
  if (!chips.some(([v]) => v === filter)) filter = "all";
  $("drawerFilters").innerHTML = chips.map(([v, label, c]) =>
    `<button class="chip-btn${filter === v ? " on" : ""}" data-filter="${esc(v)}">${esc(label)} <span>${c}</span></button>`).join("");
}

function drawerRow(t, focusId) {
  const id = esc(t.id);
  if (editingId === t.id) {
    return `<li class="d-task editing" data-row="${id}">` +
      `<input class="e-text" value="${esc(buildTitle(t.text === "(untitled)" ? "" : t.text, t.tags))}" maxlength="255" aria-label="Task">` +
      `<div class="e-row"><input type="date" class="e-date" value="${esc(t.due || "")}" aria-label="Due date">` +
      `<select class="e-prio" aria-label="Priority">` +
      ["high", "normal", "low"].map((p) => `<option value="${p}"${(t.importance || "normal") === p ? " selected" : ""}>${p[0].toUpperCase() + p.slice(1)} priority</option>`).join("") +
      `</select><span class="grow"></span>` +
      `<button class="btn ghost small" data-act="cancel" data-id="${id}">Cancel</button>` +
      `<button class="btn small" data-act="save" data-id="${id}">Save</button></div></li>`;
  }
  const meta = [
    dueLabel(t.due),
    t.id === focusId ? `<span class="due focus">Today's focus</span>` : "",
    multiList ? `<span class="list-badge">${esc(listNames[t.listId] || "")}</span>` : "",
  ].filter(Boolean).join("");
  return `<li class="d-task${t.importance === "high" ? " high" : ""}" data-row="${id}">` +
    `<button class="chk" data-act="done" data-id="${id}" title="Mark complete">${ICONS.check}</button>` +
    `<div class="d-main"><div class="t-text" data-act="edit" data-id="${id}" title="Click to edit">${esc(t.text)}${tagsHtml(t)}</div>` +
    (meta ? `<div class="d-meta">${meta}</div>` : "") + `</div>` +
    `<div class="d-actions">` +
    `<button data-act="today" data-id="${id}">Today</button>` +
    `<button data-act="tomorrow" data-id="${id}">Tmrw</button>` +
    `<button data-act="nextweek" data-id="${id}" title="Next Monday">Next wk</button>` +
    (t.due ? `<button data-act="clear" data-id="${id}" title="Remove due date">No date</button>` : "") +
    `<button data-act="edit" data-id="${id}" title="Edit">${ICONS.pencil}</button>` +
    `<button data-act="delete" data-id="${id}" title="Delete" class="danger">${ICONS.x}</button>` +
    `</div></li>`;
}

async function renderDrawer() {
  if (!drawerOpen) return;
  const focusId = await focusTaskId();
  const c = countsHtml();
  $("drawerCounts").innerHTML = `${all.length} open${c ? '<span class="sep">·</span>' + c : ""}`;
  renderFilters();
  const rows = rankTasks(all.filter(matches));
  $("drawerList").innerHTML = rows.length
    ? `<ul>${rows.map((t) => drawerRow(t, focusId)).join("")}</ul>`
    : `<p class="empty">${all.length ? "No tasks match this filter." : "Nothing open. Enjoy the clear runway."}</p>`;
  const more = $("drawerMore");
  more.href = settings.masterListUrl || "https://to-do.office.com/tasks/";
  more.textContent = settings.masterListUrl ? "Open task page" : "Open Microsoft To Do";
  if (editingId) {
    const input = document.querySelector("#drawerList .editing .e-text");
    if (input && document.activeElement?.closest?.(".editing") == null) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  }
}

function renderAll() { renderCard(); renderDrawer(); }

function openDrawer(editId = null) {
  drawerOpen = true;
  editingId = editId;
  document.body.classList.add("drawer-open");
  $("drawer").setAttribute("aria-hidden", "false");
  renderDrawer().then(() => { if (!editId) $("drawerAddInput").focus(); });
}
function closeDrawer() {
  drawerOpen = false;
  editingId = null;
  document.body.classList.remove("drawer-open");
  $("drawer").setAttribute("aria-hidden", "true");
}

async function reload(force = true) {
  const btn = $("drawerSync");
  btn.classList.add("spinning");
  try {
    await loadOpenTasks(settings, (tasks) => { all = tasks; renderAll(); }, { force });
  } catch (e) { toast("Sync failed: " + e.message, "err"); }
  btn.classList.remove("spinning");
}

// ---------- wiring ----------
function onAction(e) {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  e.preventDefault();
  const id = b.dataset.id, act = b.dataset.act;
  if (act === "done") complete(id);
  else if (act in WHEN) setDue(id, act);
  else if (act === "edit") { editingId = id; renderDrawer(); }
  else if (act === "open-edit") openDrawer(id);
  else if (act === "open") openDrawer();
  else if (act === "cancel") { editingId = null; renderDrawer(); }
  else if (act === "save") saveEdit(id);
  else if (act === "delete") remove(id);
}

function wire() {
  $("tasks").addEventListener("click", onAction);
  $("drawerList").addEventListener("click", onAction);
  $("tasks").addEventListener("submit", (e) => { e.preventDefault(); add(e.target.querySelector("input")); });
  $("drawerAdd").addEventListener("submit", (e) => { e.preventDefault(); add($("drawerAddInput"), $("drawerAddDue")); });
  $("drawerFilters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (b) { filter = b.dataset.filter; renderDrawer(); }
  });
  $("drawerList").addEventListener("keydown", (e) => {
    const row = e.target.closest(".editing");
    if (!row) return;
    if (e.key === "Enter" && e.target.tagName !== "SELECT") { e.preventDefault(); saveEdit(row.dataset.row); }
    if (e.key === "Escape") { e.stopPropagation(); editingId = null; renderDrawer(); }
  });
  $("tasksOpen").onclick = () => openDrawer();
  $("drawerClose").onclick = closeDrawer;
  $("drawerScrim").onclick = closeDrawer;
  $("drawerSync").onclick = () => reload(true);
  document.addEventListener("keydown", (e) => {
    const typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
    if (e.key === "Escape" && drawerOpen) { closeDrawer(); return; }
    if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "t" || e.key === "T") && !$("settings").open) {
      e.preventDefault();
      drawerOpen ? closeDrawer() : openDrawer();
    }
  });
  // The daily-focus widget created, renamed or completed its To Do task.
  document.addEventListener("tasks-changed", () => reload(true));
}

export async function initTasks(s) {
  settings = s;
  wire();
  $("tasks").innerHTML = `<p class="empty">Loading tasks…</p>`;
  try {
    const [lists, ids] = await Promise.all([getLists(), selectedListIds(s)]);
    lists.forEach((l) => { listNames[l.id] = l.displayName; });
    multiList = ids.length > 1;
    await loadOpenTasks(s, (tasks) => { all = tasks; renderAll(); });
  } catch (e) {
    $("tasks").innerHTML = `<p class="empty err">Couldn't load tasks: ${esc(e.message)}</p>`;
    if (e.name === "AuthRequired") throw e;
  }
}
