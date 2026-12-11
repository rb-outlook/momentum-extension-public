// Microsoft Graph helper. One automatic retry on 401.
// when the access token has expired mid-session.

import { GRAPH } from "./config.js";
import { getAccessToken, expireAccessToken } from "./auth.js";
import { isDemo } from "./util.js";
import { demoGraph } from "./demo.js";

export async function graph(method, path, body) {
  if (isDemo()) return demoGraph(method, path, body);
  const url = path.startsWith("http") ? path : GRAPH + path;
  const send = async () => fetch(url, {
    method,
    headers: { Authorization: "Bearer " + (await getAccessToken()), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  let r = await send();
  if (r.status === 401) { await expireAccessToken(); r = await send(); }
  if (r.status === 204 || r.status === 202) return null;
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    const err = new Error((data && data.error && data.error.message) || `Graph ${r.status}`);
    err.status = r.status;
    throw err;
  }
  return data;
}

// Follows @odata.nextLink up to `maxPages` pages.
export async function graphAll(path, maxPages = 5) {
  let out = [], next = path;
  for (let i = 0; i < maxPages && next; i++) {
    const data = await graph("GET", next);
    out = out.concat((data && data.value) || []);
    next = data && data["@odata.nextLink"];
  }
  return out;
}
