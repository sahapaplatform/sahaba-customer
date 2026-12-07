// بلوك المتاجر المميزة: كل قاعدة إظهار/إخفاء للحملة فى البلوك بتتكتب هنا.
//
// قاعدة أحمد (٧ ديسمبر ٢٠٢٦): المتجر المقفول مبيظهرش فى بلوك الإعلانات خالص.
// يعنى الحملة بتظهر بس لو المتجر:
//   1) موجود فى قايمة المتاجر اللى العميل شايفها فعلاً (نفس /restaurants بعد فلترة النطاق)، و
//   2) فاتح للطلب دلوقتى (is_open_for_orders).
// المتجر المقفول بيفضل فى القايمة العادية بشارة «مغلق» — بيتشال من البلوك بس.
//
// مفيش رجوع للكائن المختصر اللى راجع من ads/pick: الكائن ده مفيهوش حالة المتجر، فكان بيطلع
// كارت «مغلق» جوه البلوك. الصف الكامل من القايمة هو المصدر الوحيد.
export function adBlockItems(ads, byId) {
  if (!Array.isArray(ads) || !byId) return [];
  const out = [];
  const seen = new Set();
  for (const x of ads) {
    const id = x && x.restaurant && x.restaurant.id;
    if (!id || seen.has(id)) continue;
    const r = typeof byId.get === "function" ? byId.get(id) : byId[id];
    if (!r || r.is_open_for_orders !== true) continue;
    seen.add(id);
    out.push({ campaign_id: x.campaign_id, r });
  }
  return out;
}

// بارامترات نداء /ads/pick. stores = ids المتاجر اللى الشاشة عرضتها فعلًا، والسيرفر بيحسب
// الظهور عليها بس (من غيرها بيرجع للسلوك القديم ويحسب ظهور على متاجر مش معروضة).
// القايمة فاضية = مانبعتش البارامتر خالص، مش نبعته فاضي.
export function adsPickQuery(category, point, limit, stores) {
  const q = { category, limit: String(limit) };
  if (point && point.lat != null && point.lng != null) {
    q.lat = String(point.lat);
    q.lng = String(point.lng);
  }
  const ids = (Array.isArray(stores) ? stores : typeof stores === "string" ? stores.split(",") : [])
    .map((x) => (x == null ? "" : String(x).trim()))
    .filter(Boolean);
  if (ids.length) q.stores = ids.join(",");
  return q;
}
