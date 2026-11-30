export const API = process.env.NEXT_PUBLIC_API_BASE || "https://tarcvpgbkznnpsnyxuth.supabase.co/functions/v1/api";
// Captcha removed by owner decision 2026-11-30 (changeable, see backend README "قرارات").
// Order creation is still rate-limited server-side. To re-enable: restore
// `process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ""` here and set the env var in Vercel.
export const SITE_KEY = "";

export const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
// Per-tab memory that dies with the tab: a checkout draft survives a refresh or a back button, but a
// later visit starts clean instead of re-using an old address or an old coupon.
export const tab = {
  get(k, d = null) { try { const v = sessionStorage.getItem(k); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
  del(k) { try { sessionStorage.removeItem(k); } catch {} },
};

// the same GET asked twice at once (page open + focus/pageshow events) shares one network call
const flying = {};
function req(path, opts = {}) {
  const method = (opts.method || "GET").toUpperCase();
  if (method !== "GET") return reqNow(path, opts);
  if (flying[path]) return flying[path];
  const p = reqNow(path, opts).finally(() => { delete flying[path]; });
  flying[path] = p;
  return p;
}
async function reqNow(path, opts = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25000);
  // GETs are live data the admin can change at any moment: skip the browser cache and give every
  // read a unique URL so no CDN or intermediate cache can hand back an older copy.
  const method = (opts.method || "GET").toUpperCase();
  const url = method === "GET" ? API + path + (path.includes("?") ? "&" : "?") + "_=" + Date.now() : API + path;
  let r;
  try {
    r = await fetch(url, { ...opts, cache: "no-store", signal: ctl.signal });
  } catch (err) {
    const e = new Error(err && err.name === "AbortError" ? "TIMEOUT" : "NETWORK");
    e.code = e.message;
    e.network = true;
    throw e;
  } finally {
    clearTimeout(timer);
  }
  let j = null;
  try { j = await r.json(); } catch {}
  if (!r.ok) {
    const e = new Error((j && (j.message || j.error)) || "HTTP " + r.status);
    e.code = j && (j.code || (typeof j.error === "string" ? j.error : j.error && j.error.code));
    e.status = r.status;
    throw e;
  }
  return j;
}
// The last answer is kept (memory + sessionStorage) only as a few-seconds-old paint for going back
// to a page, never as the answer itself: anything older is ignored so an admin edit is never shown stale.
const mem = {};
export const peek = (k, maxAgeMs = 5000) => {
  const hit = mem[k];
  if (hit && Date.now() - hit.t < maxAgeMs) return hit.v;
  try {
    const raw = sessionStorage.getItem("menue:c:" + k);
    if (raw) { const h = JSON.parse(raw); if (h && typeof h.t === "number" && Date.now() - h.t < maxAgeMs) return (mem[k] = h).v; }
  } catch {}
  return null;
};
const keep = (k, v) => { const hit = { t: Date.now(), v }; mem[k] = hit; try { sessionStorage.setItem("menue:c:" + k, JSON.stringify(hit)); } catch {} return v; };
export const fcatsKey = (q) => "fcats:" + new URLSearchParams(q).toString();
export const getFoodCategories = (q) => req("/food-categories?" + new URLSearchParams(q).toString()).then((v) => keep(fcatsKey(q), v));
export const getMenu = (slug) => req("/menu/" + encodeURIComponent(slug)).then((v) => keep("menu:" + slug, v));
export const getLocations = () => req("/locations");
export const restKey = (q) => "rest:" + new URLSearchParams(q).toString();
export const getRestaurants = (q) => req("/restaurants?" + new URLSearchParams(q).toString()).then((v) => keep(restKey(q), v));
export const getOrder = (id, token) => req("/orders/" + id + "?token=" + encodeURIComponent(token));
export const markReceived = (id, token) =>
  req("/orders/" + id + "/received?token=" + encodeURIComponent(token), { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
export const quote = (body) =>
  req("/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
export const createOrder = (body, key, captcha) =>
  req("/orders", { method: "POST", headers: { "content-type": "application/json", "idempotency-key": key, "cf-turnstile-response": captcha }, body: JSON.stringify(body) });
export const payOrder = (id, token, return_url) =>
  req("/orders/" + id + "/pay?token=" + encodeURIComponent(token), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ return_url }) });
export const cancelOrder = (id, token) =>
  req("/orders/" + id + "/cancel?token=" + encodeURIComponent(token), { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
export const switchMethod = (id, token, payment_method) =>
  req("/orders/" + id + "/method?token=" + encodeURIComponent(token), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ payment_method }) });

export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

// Uploaded photos live in Supabase storage at full size (100-260KB each). They are served through the
// site's own image optimizer at the size the screen needs (WebP). If the optimizer ever refuses (quota),
// installImageFallback() in layout switches the tag back to the original file, so a picture never breaks.
const W = [128, 256, 384, 640, 828, 1080];
const STORAGE = "/storage/v1/object/public/";
export const img = (u, w = 600) => {
  if (!u) return "";
  if (u.includes("images.unsplash.com")) return u + (u.includes("?") ? "&" : "?") + "auto=format&fit=crop&w=" + w + "&q=70";
  if (u.includes(STORAGE) && u.startsWith("https://") && !/\.(svg|gif)(\?|$)/i.test(u)) {
    const px = W.find((x) => x >= w * 0.65) || W[W.length - 1];
    return "/_next/image?url=" + encodeURIComponent(u) + "&w=" + px + "&q=75";
  }
  return u;
};
export const installImageFallback = () => {
  if (typeof window === "undefined" || window.__imgFb) return;
  window.__imgFb = true;
  window.addEventListener("error", (e) => {
    const el = e.target;
    if (!el || el.tagName !== "IMG" || el.__fb) return;
    const m = /^\/_next\/image\?url=([^&]+)/.exec(el.getAttribute("src") || "");
    if (!m) return;
    el.__fb = true;
    el.src = decodeURIComponent(m[1]);
  }, true);
};

// Active orders on this device: kept until delivered / cancelled / gone, then removed.
const ACTIVE = "menue:active";
export const activeOrders = () => {
  try {
    const a = JSON.parse(store.get(ACTIVE, "[]"));
    const list = Array.isArray(a) ? a.filter((x) => x && x.id && x.token) : [];
    if (!list.length) { // migrate the single order saved by older versions
      const l = JSON.parse(store.get("menue:last", "null"));
      if (l && l.id && l.token && !l.done) return [l];
    }
    return list;
  } catch { return []; }
};
export const addActiveOrder = (o) => {
  const list = activeOrders().filter((x) => x.id !== o.id);
  list.unshift({ id: o.id, token: o.token, slug: o.slug });
  store.set(ACTIVE, JSON.stringify(list.slice(0, 5)));
};
export const removeActiveOrder = (id) => {
  store.set(ACTIVE, JSON.stringify(activeOrders().filter((x) => x.id !== id)));
  try { const l = JSON.parse(store.get("menue:last", "null")); if (l && l.id === id) store.set("menue:last", JSON.stringify({ ...l, done: true })); } catch {}
};
export const isFinished = (st) => st === "delivered" || st === "cancelled";
installImageFallback();
