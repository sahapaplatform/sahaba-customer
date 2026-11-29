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
export const getMenu = (slug) => req("/menu/" + encodeURIComponent(slug));
export const getLocations = () => req("/locations");
export const getRestaurants = (q) => req("/restaurants?" + new URLSearchParams(q).toString());
export const getOrder = (id, token) => req("/orders/" + id + "?token=" + encodeURIComponent(token));
export const quote = (body) =>
  req("/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
export const createOrder = (body, key, captcha) =>
  req("/orders", { method: "POST", headers: { "content-type": "application/json", "idempotency-key": key, "cf-turnstile-response": captcha }, body: JSON.stringify(body) });
export const payOrder = (id, token, return_url) =>
  req("/orders/" + id + "/pay?token=" + encodeURIComponent(token), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ return_url }) });

export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

export const img = (u, w = 600) => (u ? (u.includes("images.unsplash.com") ? u + (u.includes("?") ? "&" : "?") + "auto=format&fit=crop&w=" + w + "&q=70" : u) : "");
