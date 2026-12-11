// Weather from Open-Meteo (free, no key). Cached for 30 minutes.

import { swr } from "../store.js";
import { TTL } from "../config.js";
import { $, esc, isDemo } from "../util.js";
import { ICONS } from "../icons.js";
import { DEMO_WEATHER } from "../demo.js";

function describe(code, isDay) {
  if (code === 0) return ["Clear", isDay ? "sun" : "moon"];
  if (code === 1) return ["Mostly clear", isDay ? "sun" : "moon"];
  if (code === 2) return ["Partly cloudy", "partly"];
  if (code === 3) return ["Overcast", "cloud"];
  if (code === 45 || code === 48) return ["Fog", "fog"];
  if (code >= 51 && code <= 57) return ["Drizzle", "rain"];
  if (code >= 61 && code <= 67) return ["Rain", "rain"];
  if (code >= 71 && code <= 77) return ["Snow", "snow"];
  if (code >= 80 && code <= 82) return ["Showers", "rain"];
  if (code === 85 || code === 86) return ["Snow showers", "snow"];
  if (code >= 95) return ["Thunderstorms", "storm"];
  return ["", "cloud"];
}

async function fetchWeather(loc) {
  if (isDemo()) return DEMO_WEATHER;
  const q = new URLSearchParams({
    latitude: loc.lat, longitude: loc.lon,
    current: "temperature_2m,weather_code,is_day",
    daily: "temperature_2m_max,temperature_2m_min,weather_code",
    temperature_unit: "fahrenheit",
    timezone: loc.tz || "auto",
    forecast_days: "1",
  });
  const r = await fetch("https://api.open-meteo.com/v1/forecast?" + q);
  if (!r.ok) throw new Error("Weather " + r.status);
  return r.json();
}

export function loadWeather(s) {
  const el = $("weather");
  const loc = s.location;
  return swr("weather:" + loc.lat + "," + loc.lon, TTL.weather, () => fetchWeather(loc), (w) => {
    const c = w.current, d = w.daily;
    const [label, icon] = describe(c.weather_code, c.is_day);
    const hi = Math.round(d.temperature_2m_max[0]), lo = Math.round(d.temperature_2m_min[0]);
    el.innerHTML =
      `<div class="wx-now" title="${esc(label)} · High ${hi}° · Low ${lo}°">${ICONS[icon]}<span class="wx-temp">${Math.round(c.temperature_2m)}°</span></div>` +
      `<div class="wx-loc">${esc(loc.name)}</div>` +
      `<div class="wx-range">${esc(label)} · H ${hi}° L ${lo}°</div>`;
  }).catch((e) => { el.innerHTML = `<div class="wx-loc">${esc(loc.name)}</div><div class="wx-range">Weather unavailable</div>`; console.warn(e); });
}
