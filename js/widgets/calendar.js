// Today's Outlook calendar: what's on now, a countdown to the next meeting, a Join button for
// Teams meetings, and the rest of the day.

import { graph } from "../graph.js";
import { swr } from "../store.js";
import { TTL } from "../config.js";
import { $, esc, graphDate, fmtTime, fmtDuration, todayStr } from "../util.js";
import { ICONS } from "../icons.js";

let settings, events = [], allDay = [], ticker = null;

async function fetchToday() {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  const q = new URLSearchParams({
    startDateTime: start.toISOString(),
    endDateTime: end.toISOString(),
    $select: "subject,start,end,isAllDay,isCancelled,showAs,onlineMeeting,webLink,location",
    $orderby: "start/dateTime",
    $top: "50",
  });
  const d = await graph("GET", "/me/calendarView?" + q);
  return (d && d.value) || [];
}

function joinBtn(e) {
  const url = e.onlineMeeting && e.onlineMeeting.joinUrl;
  return url ? `<a class="join" href="${esc(url)}" target="_blank" rel="noopener">${ICONS.video}Join</a>` : "";
}

function render() {
  const el = $("calendar");
  const now = Date.now();
  const upcoming = events.filter((e) => e.end > now);
  const current = upcoming.filter((e) => e.start <= now);
  const next = upcoming.filter((e) => e.start > now);
  let html = "";

  if (allDay.length) html += `<div class="allday">${allDay.map((e) => `<span class="chip">${esc(e.subject)}</span>`).join("")}</div>`;

  const hero = current[0] || next[0];
  if (hero) {
    const isNow = hero.start <= now;
    const when = isNow
      ? `Now · ends ${fmtTime(new Date(hero.end), settings.clock24)}`
      : `In ${fmtDuration(hero.start - now)} · ${fmtTime(new Date(hero.start), settings.clock24)}`;
    html += `<div class="next${isNow ? " now" : ""}${!isNow && hero.start - now < 5 * 60e3 ? " soon" : ""}">` +
      `<div class="next-when">${when}</div>` +
      `<div class="next-subj">${esc(hero.subject)}</div>` +
      (hero.location ? `<div class="next-loc">${esc(hero.location)}</div>` : "") +
      joinBtn(hero) + `</div>`;
  }

  const rest = upcoming.filter((e) => e !== hero).slice(0, 4);
  if (rest.length) {
    html += `<ul class="agenda">` + rest.map((e) =>
      `<li><span class="a-time">${fmtTime(new Date(e.start), settings.clock24)}</span>` +
      `<span class="a-subj">${esc(e.subject)}</span>${joinBtn(e)}</li>`).join("") + `</ul>`;
  }
  const more = upcoming.length - 1 - rest.length;
  if (more > 0) html += `<a class="more" href="https://outlook.office.com/calendar/view/day" target="_blank" rel="noopener">+${more} more today</a>`;
  if (!hero) html += `<p class="empty">No more meetings today.</p>`;
  el.innerHTML = html;
}

function ingest(raw) {
  const today = todayStr();
  const live = raw.filter((e) => !e.isCancelled);
  allDay = live.filter((e) => e.isAllDay && e.start.dateTime.slice(0, 10) <= today);
  events = live.filter((e) => !e.isAllDay).map((e) => ({
    subject: e.subject || "(no title)",
    start: graphDate(e.start).getTime(),
    end: graphDate(e.end).getTime(),
    location: (e.location && e.location.displayName) || "",
    onlineMeeting: e.onlineMeeting,
  }));
  render();
}

export async function initCalendar(s) {
  settings = s;
  $("calendar").innerHTML = `<p class="empty">Loading calendar…</p>`;
  try {
    // The cache key includes the date so yesterday's meetings never show.
    await swr("calendar:" + todayStr(), TTL.calendar, fetchToday, ingest);
  } catch (e) {
    $("calendar").innerHTML = `<p class="empty err">Couldn't load calendar: ${esc(e.message)}</p>`;
    if (e.name === "AuthRequired") throw e;
  }
  clearInterval(ticker);
  ticker = setInterval(render, 30e3);
}
