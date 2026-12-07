export const API = process.env.NEXT_PUBLIC_API_BASE || "https://tarcvpgbkznnpsnyxuth.supabase.co/functions/v1/api";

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
  // تثبيت منطقة الدالة على منطقة قاعدة البيانات (eu-west-1) بدل أقرب نقطة للمستخدم
  const raw = method === "GET" ? API + path + (path.includes("?") ? "&" : "?") + "_=" + Date.now() : API + path;
  const url = raw + (raw.includes("?") ? "&" : "?") + "forceFunctionRegion=eu-west-1";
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
    const raw = sessionStorage.getItem("sahaba:c:" + k);
    if (raw) { const h = JSON.parse(raw); if (h && typeof h.t === "number" && Date.now() - h.t < maxAgeMs) return (mem[k] = h).v; }
  } catch {}
  return null;
};
const keep = (k, v) => { const hit = { t: Date.now(), v }; mem[k] = hit; try { sessionStorage.setItem("sahaba:c:" + k, JSON.stringify(hit)); } catch {} return v; };
export const fcatsKey = (q) => "fcats:" + new URLSearchParams(q).toString();
export const getFoodCategories = (q) => req("/food-categories?" + new URLSearchParams(q).toString()).then((v) => keep(fcatsKey(q), v));
// التصنيفات الرئيسية (أنواع المتاجر) المفعّلة، بترتيب الأدمن
export const stypesKey = () => "stypes";
export const getStoreTypes = () => req("/store-types").then((v) => keep(stypesKey(), v));
// point (optional): the response then carries `delivery` = the final fee and distance for this customer
export const getMenu = (slug, point) => req("/menu/" + encodeURIComponent(slug) + (point ? "?lat=" + point.lat + "&lng=" + point.lng : "")).then((v) => keep("menu:" + slug, v));
export const restKey = (q) => "rest:" + new URLSearchParams(q).toString();
export const getRestaurants = (q) => req("/restaurants?" + new URLSearchParams(q).toString()).then((v) => keep(restKey(q), v));
// قسم الإعلانات: بلوك المتاجر المميزة. التصنيف إجبارى فى الـAPI، والمتاجر هى اللى العميل شايفها فعلاً.
// بيرجع { campaigns: [{ campaign_id, restaurant }] } مرتّب بالأقل ظهوراً. فاضى = مفيش إعلانات.
// المتاجر مبقتش تتبعت: السيرفر بياخد الحملات الشغالة مباشرة، فالمتجر الدافع بيظهر حتى لو بره
// أول ٢٠ متجر فى القايمة. بنبعت الموقع عشان السيرفر يحسب رسوم التوصيل لكل متجر فى البلوك.
export const getAdsPick = (category, point, limit = 4) => {
  const q = { category, limit: String(limit) };
  if (point && point.lat != null && point.lng != null) { q.lat = String(point.lat); q.lng = String(point.lng); }
  return req("/ads/pick?" + new URLSearchParams(q).toString());
};
// نقرة على متجر مميز: عدّاد بس. لو فشلت مبتأثرش على فتح المتجر.
export const adClick = (campaign_id) =>
  req("/ads/click", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ campaign_id }) }).catch(() => null);
// accept-then-process queue: the order is confirmed a moment after the number comes back
export const getQueued = (id) => req("/queue/" + id);
// The order token is the key to one order: it goes in a header, never in the URL. A token in the URL
// ends up in the address bar, the browser history, the Referer and every access log; the API accepts
// it as x-order-token on every /orders/:id route (public.ts reads the header as well as ?token=, so
// old links keep working).
const oTok = (token, extra) => ({ ...(token ? { "x-order-token": token } : {}), ...extra });
export const getOrder = (id, token) => req("/orders/" + id, { headers: oTok(token) });
export const markReceived = (id, token) =>
  req("/orders/" + id + "/received", { method: "POST", headers: oTok(token, { "content-type": "application/json" }), body: "{}" });
export const quote = (body) =>
  req("/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
export const createOrder = (body, key) =>
  req("/orders", { method: "POST", headers: { "content-type": "application/json", "idempotency-key": key }, body: JSON.stringify(body) });
export const payOrder = (id, token, return_url) =>
  req("/orders/" + id + "/pay", { method: "POST", headers: oTok(token, { "content-type": "application/json" }), body: JSON.stringify({ return_url }) });
export const cancelOrder = (id, token) =>
  req("/orders/" + id + "/cancel", { method: "POST", headers: oTok(token, { "content-type": "application/json" }), body: "{}" });
export const switchMethod = (id, token, payment_method) =>
  req("/orders/" + id + "/method", { method: "POST", headers: oTok(token, { "content-type": "application/json" }), body: JSON.stringify({ payment_method }) });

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

// Device orders history ("طلباتي"): every order placed on this device, newest first. Delivered and
// cancelled orders stay on the list so the customer can reopen them; the list is capped and lives
// only on this device (no account, nothing server-side).
const ORDERS = "sahaba:orders";
export const deviceOrders = () => {
  try {
    const a = JSON.parse(store.get(ORDERS, "[]"));
    return Array.isArray(a) ? a.filter((x) => x && x.id && x.token) : [];
  } catch { return []; }
};
// Insert a new order at the front, or patch the one already listed. A status refresh must not move
// the order or wipe fields the caller did not pass, so updates merge over the stored row.
export const upsertDeviceOrder = (o) => {
  if (!o || !o.id || !o.token) return;
  const all = deviceOrders();
  const prev = all.find((x) => x.id === o.id);
  const rest = all.filter((x) => x.id !== o.id);
  const row = prev
    ? { ...prev, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "")) }
    : { id: o.id, token: o.token, slug: o.slug, name: o.name, n: o.n, total: o.total, type: o.type, st: o.st, pay: o.pay, pm: o.pm, ts: Date.now() };
  if (prev) {
    const i = all.indexOf(prev);
    all[i] = row;
    store.set(ORDERS, JSON.stringify(all));
  } else {
    rest.unshift(row);
    store.set(ORDERS, JSON.stringify(rest.slice(0, 15)));
  }
};
export const removeDeviceOrder = (id) => store.set(ORDERS, JSON.stringify(deviceOrders().filter((x) => x.id !== id)));
export const clearFinishedOrders = () => store.set(ORDERS, JSON.stringify(deviceOrders().filter((x) => !isFinished(x.st))));

// The customer's details from their last order: name, phone, address and payment choice. Saved on
// the device only, and prefilled into the next checkout so a repeat order needs no re-typing. Every
// field stays editable, and the next order replaces what is saved.
const PROFILE = "sahaba:profile";
export const getProfile = () => { try { const p = JSON.parse(store.get(PROFILE, "null")); return p && typeof p === "object" ? p : {}; } catch { return {}; } };
export const saveProfile = (p) => { try { store.set(PROFILE, JSON.stringify(p && typeof p === "object" ? p : {})); } catch {} };

// Active orders on this device: kept until delivered / cancelled / gone, then removed.
const ACTIVE = "sahaba:active";
export const activeOrders = () => {
  try {
    const a = JSON.parse(store.get(ACTIVE, "[]"));
    const list = Array.isArray(a) ? a.filter((x) => x && x.id && x.token) : [];
    if (!list.length) { // migrate the single order saved by older versions
      const l = JSON.parse(store.get("sahaba:last", "null"));
      if (l && l.id && l.token && !l.done) return [l];
    }
    return list;
  } catch { return []; }
};
export const addActiveOrder = (o) => {
  const list = activeOrders().filter((x) => x.id !== o.id);
  list.unshift({ id: o.id, token: o.token, slug: o.slug });
  store.set(ACTIVE, JSON.stringify(list.slice(0, 5)));
  upsertDeviceOrder(o); // the same order also lands in the "طلباتي" history
};
export const removeActiveOrder = (id) => {
  store.set(ACTIVE, JSON.stringify(activeOrders().filter((x) => x.id !== id)));
  try { const l = JSON.parse(store.get("sahaba:last", "null")); if (l && l.id === id) store.set("sahaba:last", JSON.stringify({ ...l, done: true })); } catch {}
};
// The order token for an order this device knows about: the "طلباتي" history first, then the active
// list, then the last order placed here. This is what lets the order page work without a token in the
// URL, and it is the only place the token is looked up.
export const orderToken = (id) => {
  if (!id) return null;
  const row = deviceOrders().find((x) => x.id === id) || activeOrders().find((x) => x.id === id);
  if (row && row.token) return row.token;
  try {
    const l = JSON.parse(store.get("sahaba:last", "null"));
    if (l && l.id === id && l.token) return l.token;
  } catch {}
  return null;
};

export const isFinished = (st) => st === "delivered" || st === "cancelled";

// Status-change signal for the floating "طلباتي" button: "sahaba:seen" holds the last status the
// customer has looked at per order, "sahaba:unack" the orders whose status moved since. Opening
// طلباتي or an order page marks everything as seen.
const jget = (k) => { try { const v = JSON.parse(store.get(k, "{}")); return v && typeof v === "object" ? v : {}; } catch { return {}; } };
export const unseenOrders = () => Object.keys(jget("sahaba:unack"));
export const markOrdersSeen = () => {
  const seen = {};
  deviceOrders().forEach((x) => { if (x.st) seen[x.id] = x.st; });
  try { store.set("sahaba:seen", JSON.stringify(seen)); store.set("sahaba:unack", "{}"); } catch {}
};
// Compares the device's orders with what the customer last saw. Returns the ids that changed.
export const flagStatusChanges = () => {
  const seen = jget("sahaba:seen"), un = jget("sahaba:unack"), changed = [];
  deviceOrders().forEach((x) => {
    if (!x.st) return;
    if (seen[x.id] && seen[x.id] !== x.st) { un[x.id] = 1; changed.push(x.id); }
    seen[x.id] = x.st;
  });
  Object.keys(un).forEach((id) => { if (!deviceOrders().some((x) => x.id === id)) delete un[id]; });
  try { store.set("sahaba:seen", JSON.stringify(seen)); store.set("sahaba:unack", JSON.stringify(un)); } catch {}
  return changed;
};
installImageFallback();

// ---- إشعارات الطلب (Web Push) ----
// دالة Supabase مستقلة "push": بتسجل اشتراك المتصفح على طلب معين، والباك اند بيبعت
// الإشعار بنفسه لما حالة الطلب تتغير. الاشتراك محمي بتوكن الطلب نفسه.
export const PUSH_API = process.env.NEXT_PUBLIC_PUSH_API_BASE || "https://tarcvpgbkznnpsnyxuth.supabase.co/functions/v1/push";
async function reqPush(path, body) {
  let r;
  try {
    r = await fetch(PUSH_API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch (err) { const e = new Error("NETWORK"); e.code = "NETWORK"; e.network = true; throw e; }
  let j = null;
  try { j = await r.json(); } catch {}
  if (!r.ok) { const e = new Error((j && j.message) || "HTTP " + r.status); e.status = r.status; throw e; }
  return j;
}
export const pushSubscribe = (body) => reqPush("/subscribe", body);
export const pushUnsubscribe = (endpoint) => reqPush("/unsubscribe", { endpoint });
