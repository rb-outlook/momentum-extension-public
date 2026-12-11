// "What is your main focus for today?" Saved as a high-importance To Do task due today,
// tagged #focus, so it also shows up in Microsoft To Do.

import { sync } from "../store.js";
import { $, esc, todayStr, dueBody, toast } from "../util.js";
import { ICONS } from "../icons.js";
import { createTask, patchTask, deleteTask, defaultListId } from "../todo.js";

let signedIn = false;

async function getFocus() {
  const f = await sync.get("focus");
  return f && f.date === todayStr() ? f : null;
}

function askView(prefill = "") {
  const el = $("focus");
  el.innerHTML =
    `<label for="focusInput" class="focus-q">What is your main focus for today?</label>` +
    `<input id="focusInput" class="focus-input" autocomplete="off" maxlength="200" value="${esc(prefill)}">`;
  const input = $("focusInput");
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); save(input.value.trim()); }
    if (e.key === "Escape" && prefill) render();
  });
  if (prefill) { input.focus(); input.select(); }
}

function setView(f) {
  const el = $("focus");
  el.innerHTML =
    `<div class="focus-label">Today</div>` +
    `<div class="focus-row${f.done ? " done" : ""}">` +
    `<button class="chk big" id="focusChk" title="${f.done ? "Mark not done" : "Mark done"}">${ICONS.check}</button>` +
    `<span class="focus-text">${esc(f.text)}</span>` +
    `<button class="icon-btn subtle" id="focusEdit" title="Edit">${ICONS.pencil}</button></div>` +
    (f.done ? `<div class="focus-praise">Nice work.</div>` : "");
  $("focusChk").onclick = () => toggle(f);
  $("focusEdit").onclick = () => askView(f.text);
}

async function render() {
  const f = await getFocus();
  if (f) setView(f); else askView();
}

async function save(text) {
  const prev = await getFocus();
  if (!text) {
    // Clearing the focus removes its To Do task too (unless it was already completed).
    if (prev && prev.taskId && !prev.done && signedIn) {
      try { await deleteTask(prev.listId, prev.taskId); } catch (e) { console.warn(e); }
    }
    await sync.remove("focus");
    document.dispatchEvent(new Event("tasks-changed"));
    return render();
  }
  const f = { date: todayStr(), text, done: prev ? prev.done : false, taskId: prev && prev.taskId, listId: prev && prev.listId };
  await sync.set("focus", f);
  setView(f);
  if (!signedIn) return;
  try {
    if (f.taskId) {
      await patchTask(f.listId, f.taskId, { title: text + " #focus" });
    } else {
      const listId = await defaultListId();
      const t = await createTask(listId, { title: text + " #focus", importance: "high", dueDateTime: dueBody(f.date) });
      f.taskId = t.id; f.listId = listId;
      await sync.set("focus", f);
    }
    document.dispatchEvent(new Event("tasks-changed"));
  } catch (e) { toast("Saved here, but couldn't sync to To Do: " + e.message, "err"); }
}

async function toggle(f) {
  f.done = !f.done;
  await sync.set("focus", f);
  setView(f);
  if (signedIn && f.taskId) {
    try { await patchTask(f.listId, f.taskId, { status: f.done ? "completed" : "notStarted" }); document.dispatchEvent(new Event("tasks-changed")); }
    catch (e) { toast("Couldn't update To Do: " + e.message, "err"); }
  }
}

// The task drawer completed (or un-completed) today's focus task.
document.addEventListener("task-status", async (e) => {
  const f = await getFocus();
  if (f && f.taskId === e.detail.id && f.done !== e.detail.done) { f.done = e.detail.done; await sync.set("focus", f); setView(f); }
});

export function initFocus(isSignedIn) {
  signedIn = isSignedIn;
  return render();
}

export async function currentFocusText() {
  const f = await getFocus();
  return f && !f.done ? f.text : "";
}
