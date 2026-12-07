// مقارنة الرسوم بالاقتباس: بنبعت ٥ سلات حقيقية لـ/quote ونتأكد إن
//   total = subtotal + service_fee + delivery_fee + tax − discount
// وإن الرسوم = pct × max(subtotal − discount − by_funding.platform, 0) + fixed
// (pct و fixed بنطلعهم من الاقتباسات نفسها بمقارنة سلتين بنفس المتجر، مش من كود الواجهة).
const API = process.env.API_BASE || "https://tarcvpgbkznnpsnyxuth.supabase.co/functions/v1/api";
const POINT = { lat: 31.2001, lng: 29.9187 };
const round2 = (n) => Math.round(n * 100) / 100;
const q = async (body) => {
  const r = await fetch(API + "/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("quote " + r.status + " " + (await r.text()).slice(0, 120));
  return r.json();
};
const menu = async (slug) => (await fetch(`${API}/menu/${slug}?lat=${POINT.lat}&lng=${POINT.lng}`)).json();
const firstSimple = (m) => {
  for (const c of m.categories || []) for (const i of c.items || []) if (i.is_available !== false && !(i.variants || []).length && !(i.modifier_groups || []).length) return i;
  return null;
};

const STORES = ["test-full-look", "demo", "shawarma-sultan"];
const rows = [];
for (const slug of STORES) {
  const m = await menu(slug);
  const it = firstSimple(m);
  if (!it) { console.log(`${slug}: مفيش صنف بسيط — اتخطّى`); continue; }
  for (const qty of [1, 3]) {
    rows.push({ slug, item: it.id, name: it.name, qty, type: qty === 1 ? "pickup" : "delivery" });
  }
}
const out = [];
for (const row of rows) {
  const body = { slug: row.slug, order_type: row.type, items: [{ menu_item_id: row.item, quantity: row.qty }] };
  if (row.type === "delivery") { body.delivery_lat = POINT.lat; body.delivery_lng = POINT.lng; }
  const r = await q(body);
  const sum = round2(r.subtotal + r.service_fee + r.delivery_fee + Number(r.tax || 0) - r.discount);
  const ok = Math.abs(sum - r.total) < 0.005;
  out.push({ ...row, subtotal: r.subtotal, fee: r.service_fee, delivery: r.delivery_fee, discount: r.discount, total: r.total, sum, ok, platform: r.by_funding ? r.by_funding.platform : null });
}
console.table(out.map(({ slug, name, qty, type, subtotal, fee, delivery, discount, total, ok }) => ({ store: slug, item: name, qty, type, subtotal, fee, delivery, discount, total, consistent: ok })));

// pct و fixed من سلات نفس المتجر: fee = pct × (subtotal − discount − platform) + fixed
const byStore = {};
for (const r of out) (byStore[r.slug] = byStore[r.slug] || []).push(r);
let bad = 0;
for (const [slug, list] of Object.entries(byStore)) {
  if (list.length < 2) continue;
  const [a, b] = list;
  const ba = a.subtotal - a.discount - (a.platform || 0), bb = b.subtotal - b.discount - (b.platform || 0);
  if (bb === ba) continue;
  const pct = round2(((b.fee - a.fee) / (bb - ba)) * 100);
  const fixed = round2(a.fee - (ba * pct) / 100);
  const check = list.every((r) => Math.abs(round2((r.subtotal - r.discount - (r.platform || 0)) * pct / 100 + fixed) - r.fee) < 0.011);
  console.log(`${slug}: الرسوم = ${pct}% × (المجموع − الخصم − تمويل المنصة) + ${fixed} ج.م — مطابق على ${list.length} سلة: ${check ? "أيوه" : "لأ"}`);
  if (!check) bad++;
}
for (const r of out) if (!r.ok) bad++;
console.log(bad ? `فيه ${bad} اختلاف` : "كله متسق");
process.exit(bad ? 1 : 0);
