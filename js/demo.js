// Demo mode (open newtab.html?demo): fake Microsoft 365 data so the dashboard can be previewed
// without signing in. Nothing here touches the network.

function at(h, m) { const d = new Date(); d.setHours(h, m, 0, 0); return d; }
function rel(mins) { return new Date(Date.now() + mins * 60e3); }
function g(d) { return { dateTime: d.toISOString().replace("Z", "0000"), timeZone: "UTC" }; }
function day(offset) { const d = new Date(); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); }

const state = {
  lists: [
    { id: "L1", displayName: "Tasks", wellknownListName: "defaultList" },
    { id: "L2", displayName: "Work", wellknownListName: "none" },
  ],
  tasks: {
    L1: [
      { id: "t1", title: "Ship the sample release #ops", importance: "high", status: "notStarted", dueDateTime: { dateTime: day(-1) + "T00:00:00.0000000", timeZone: "UTC" } },
      { id: "t2", title: "Review the demo brief #board", importance: "high", status: "notStarted", dueDateTime: { dateTime: day(0) + "T00:00:00.0000000", timeZone: "UTC" } },
      { id: "t3", title: "Call the sample partner #sales", importance: "normal", status: "notStarted", dueDateTime: { dateTime: day(2) + "T00:00:00.0000000", timeZone: "UTC" } },
      { id: "t4", title: "Book a sample offsite", importance: "normal", status: "notStarted" },
      { id: "t5", title: "Expense report", importance: "low", status: "notStarted" },
    ],
    L2: [],
  },
};

let seq = 100;

export async function demoGraph(method, path, body) {
  await new Promise((r) => setTimeout(r, 60));
  const p = path.replace(/^https:\/\/graph\.microsoft\.com\/v1\.0/, "");
  if (p.startsWith("/me/presence")) return null;
  if (p === "/me" || p.startsWith("/me?")) return { displayName: "Demo User", givenName: "Demo", mail: "demo@example.com" };
  if (p.startsWith("/me/mailboxSettings")) {
    return { workingHours: { daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], startTime: "00:00:00.0000000", endTime: "23:59:00.0000000" } };
  }
  if (p.startsWith("/me/todo/lists") && !p.includes("/tasks")) return { value: state.lists };
  const m = p.match(/^\/me\/todo\/lists\/([^/]+)\/tasks(?:\/([^/?]+))?/);
  if (m) {
    const list = state.tasks[m[1]] || (state.tasks[m[1]] = []);
    if (method === "GET") return { value: list };
    if (method === "POST") { const t = { id: "t" + seq++, status: "notStarted", importance: "normal", ...body }; list.unshift(t); return t; }
    const t = list.find((x) => x.id === m[2]);
    if (method === "PATCH" && t) { Object.assign(t, body); return t; }
    if (method === "DELETE") { const i = list.findIndex((x) => x.id === m[2]); if (i >= 0) list.splice(i, 1); return null; }
  }
  if (p.startsWith("/me/calendarView")) {
    return {
      value: [
        { subject: "Leadership stand-up", start: g(at(8, 30)), end: g(at(9, 0)), isAllDay: false, isCancelled: false, showAs: "busy", onlineMeeting: { joinUrl: "https://teams.microsoft.com/" } },
        { subject: "Pipeline review with sales", start: g(rel(-20)), end: g(rel(25)), isAllDay: false, isCancelled: false, showAs: "busy", onlineMeeting: { joinUrl: "https://teams.microsoft.com/" } },
        { subject: "1:1 with a teammate", start: g(rel(50)), end: g(rel(80)), isAllDay: false, isCancelled: false, showAs: "busy", onlineMeeting: { joinUrl: "https://teams.microsoft.com/" } },
        { subject: "Planning block", start: g(rel(150)), end: g(rel(210)), isAllDay: false, isCancelled: false, showAs: "busy", location: { displayName: "HQ, Room 2" } },
        { subject: "Company holiday party", start: { dateTime: day(0) + "T00:00:00.0000000", timeZone: "UTC" }, end: { dateTime: day(1) + "T00:00:00.0000000", timeZone: "UTC" }, isAllDay: true, isCancelled: false },
      ],
    };
  }
  return null;
}

export const DEMO_WEATHER = {
  current: { temperature_2m: 64, weather_code: 2, is_day: 1 },
  daily: { temperature_2m_max: [71], temperature_2m_min: [48], weather_code: [2] },
};

export const DEMO_ACCOUNT = { name: "Demo User", username: "demo@example.com" };
