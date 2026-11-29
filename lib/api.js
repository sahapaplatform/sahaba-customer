export const API = process.env.NEXT_PUBLIC_API_BASE || "https://tarcvpgbkznnpsnyxuth.supabase.co/functions/v1/api";
export const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

export const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

async function req(path, opts = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25000);
  let r;
  try {
    r = await fetch(API + path, { ...opts, signal: ctl.signal });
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
// stale-while-revalidate: the last answer is kept (memory + sessionStorage) so going back to a page shows it instantly
const mem = {};
export const peek = (k) => {
  if (mem[k] !== undefined) return mem[k];
  try { const v = sessionStorage.getItem("menue:c:" + k); if (v) return (mem[k] = JSON.parse(v)); } catch {}
  return null;
};
const keep = (k, v) => { mem[k] = v; try { sessionStorage.setItem("menue:c:" + k, JSON.stringify(v)); } catch {} return v; };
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

export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

export const img = (u, w = 600) => (u ? (u.includes("images.unsplash.com") ? u + (u.includes("?") ? "&" : "?") + "auto=format&fit=crop&w=" + w + "&q=70" : u) : "");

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
