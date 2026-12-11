// Microsoft To Do data access (shared by the Daily Focus and Top Tasks widgets).

import { graph, graphAll } from "./graph.js";
import { swr, invalidate, local } from "./store.js";
import { TTL } from "./config.js";
import { splitTitle, todayStr } from "./util.js";

export function mapTask(t, listId) {
  const s = splitTitle(t.title);
  return {
    id: t.id, listId, title: t.title, text: s.text || "(untitled)", tags: s.tags,
    importance: t.importance || "normal",
    due: t.dueDateTime && t.dueDateTime.dateTime ? t.dueDateTime.dateTime.slice(0, 10) : null,
    done: t.status === "completed",
    created: t.createdDateTime || "",
  };
}

let listsCache = null;
export async function getLists() {
  if (listsCache) return listsCache;
  await swr("lists", TTL.lists, async () => {
    const d = await graph("GET", "/me/todo/lists");
    return (d && d.value) || [];
  }, (v) => { listsCache = v; });
  return listsCache || [];
}

export async function defaultListId() {
  const lists = await getLists();
  const def = lists.find((l) => l.wellknownListName === "defaultList") || lists[0];
  return def ? def.id : null;
}

export async function selectedListIds(settings) {
  const lists = await getLists();
  const valid = (settings.taskListIds || []).filter((id) => lists.some((l) => l.id === id));
  if (valid.length) return valid;
  const def = await defaultListId();
  return def ? [def] : [];
}

async function fetchOpenTasks(listIds) {
  const groups = await Promise.all(listIds.map(async (lid) => {
    const raw = await graphAll(`/me/todo/lists/${lid}/tasks?$top=100`, 3);
    return raw.map((t) => mapTask(t, lid)).filter((t) => !t.done);
  }));
  return [].concat(...groups);
}

// Calls render(tasks) with cached tasks first, then fresh ones.
export async function loadOpenTasks(settings, render, opts) {
  const ids = await selectedListIds(settings);
  return swr("tasks:" + ids.join(","), TTL.tasks, () => fetchOpenTasks(ids), render, opts);
}
export async function cacheTasks(settings, tasks) {
  const ids = await selectedListIds(settings);
  await local.set("cache:tasks:" + ids.join(","), { t: Date.now(), data: tasks });
}
export async function invalidateTasks(settings) {
  const ids = await selectedListIds(settings);
  await invalidate("tasks:" + ids.join(","));
}

// Most urgent first: overdue, due today, high importance, due this week, the rest.
export function rankTasks(tasks) {
  const today = todayStr();
  const week = todayStr(new Date(Date.now() + 7 * 864e5));
  const score = (t) => {
    if (t.due && t.due < today) return 0;
    if (t.due === today) return 1;
    if (t.importance === "high") return 2;
    if (t.due && t.due <= week) return 3;
    if (t.importance === "low") return 5;
    return 4;
  };
  return tasks.slice().sort((a, b) =>
    score(a) - score(b) ||
    (a.due || "9999").localeCompare(b.due || "9999") ||
    a.created.localeCompare(b.created));
}

export async function createTask(listId, body) {
  return mapTask(await graph("POST", `/me/todo/lists/${listId}/tasks`, body), listId);
}
export async function patchTask(listId, id, body) {
  return graph("PATCH", `/me/todo/lists/${listId}/tasks/${id}`, body);
}
export async function deleteTask(listId, id) {
  return graph("DELETE", `/me/todo/lists/${listId}/tasks/${id}`);
}
