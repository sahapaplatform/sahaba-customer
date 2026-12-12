// كل اللي بيتخزن على جهاز العميل: التفضيلات، طلبات الجهاز، بيانات العميل، والسلة.
// مفيش شبكة هنا خالص — التخزين بس، عشان الصفحات تفضل تقرا منه من غير ما تعرف تفاصيل الـ localStorage.

// مفتاح مؤشر صاحب السلة: أي متجر سلة العميل المليانة بتاعته دلوقتي (عشان نسأل قبل خلط متجرين).
// مكانه هنا مع باقي مفاتيح التخزين، والفيوتشرز بتستورده من core مش من بعضها.
export const CART_OWNER_KEY = "sahaba:cartOwner";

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
