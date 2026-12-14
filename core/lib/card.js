// What the restaurant card (home list) and the restaurant page header show from the restaurant
// data: the discount badges (capped), the payment methods, the minimum order and the closing
// time. Pure logic so both screens use one rule and it can be tested without React.

// At most this many discount badges on a card; the rest collapse into a "+N" chip so a restaurant
// with many discounts never pushes the card layout around.
export const MAX_DISCOUNTS = 3;

// The discounts a card shows, in the order the API sent them, plus how many did not fit.
// "discounts" is the full list; "discount" (the single best one) is the fallback for older payloads.
// الوحدة جزء من الشارة مش زينة: نص جاي من لوحة التاجر من غير وحدة («خصم 20» / «خصم 100»)
// بيتصلّح من نوع الخصم وقيمته، فالعميل ما يشوفش رقم من غير % أو ج.م. النص الطويل بيتقصّ من
// آخره في الـCSS (الحتة الوصفية زي «على منتجات مختارة»)، والوحدة بتفضل ظاهرة دايمًا.
export function discountText(d, lang) {
  const raw = ((lang === "en" ? d && d.text_en : d && d.text_ar) || (d && d.text_ar) || (d && d.text_en) || "").trim();
  if (!raw) return "";
  const num = Number(d && d.value);
  if (!Number.isFinite(num)) return raw;
  const pct = d && d.type === "percentage";
  const hasUnit = pct ? raw.includes("%") : /(ج\.م|جنيه|EGP|LE\b)/i.test(raw);
  if (hasUnit) return raw;
  const s = String(num);
  const i = raw.indexOf(s);
  if (i < 0) return raw;
  const unit = pct ? "%" : (lang === "en" ? " EGP" : " ج.م");
  return raw.slice(0, i + s.length) + unit + raw.slice(i + s.length);
}

export function discountBadges(r, lang, max = MAX_DISCOUNTS) {
  const all = (Array.isArray(r && r.discounts) && r.discounts.length
    ? r.discounts
    : (r && r.discount ? [r.discount] : []))
    .map((d) => ({ d, text: discountText(d, lang) }))
    .filter((x) => x.text);
  const list = all.slice(0, Math.max(0, max));
  return { list, more: Math.max(all.length - list.length, 0) };
}

// The restaurant's closing time whenever it is inside its working window (including an overnight
// spill from yesterday). Pass maxMinutes to cap how far ahead it shows. The API sends closes_at
// ("HH:MM" in Cairo, Africa/Cairo — computed server-side from the working hours, never the device
// timezone) and minutes_to_close with the card data.
export function closingAt(r, maxMinutes) {
  const m = Number(r && r.minutes_to_close);
  const at = String((r && r.closes_at) || "");
  if (!Number.isFinite(m) || m <= 0) return null;
  if (maxMinutes != null && m > maxMinutes) return null;
  return /^\d{2}:\d{2}$/.test(at) ? at : null;
}

// The header's "يقفل الساعة" chip shows only in the last hour before closing (owner decision
// 2026-12-02), always in the urgency color while it is up.
export const HEADER_CLOSING_MINUTES = 60;

// "يفتح في الساعة" on the exterior card: the API sends opens_at ("HH:MM" in Cairo) only when the
// store is closed and still opens later today — null when open, 24h, day off, or manually closed
// inside its window (those show plain مقفول).
export function openingAt(r) {
  const at = String((r && r.opens_at) || "");
  return /^\d{2}:\d{2}$/.test(at) ? at : null;
}

// "يقفل الساعة" urgency: the window ends within the limit.
export const CLOSING_SOON_MINUTES = 120;
export function closingSoon(r, maxMinutes = CLOSING_SOON_MINUTES) {
  return closingAt(r, maxMinutes);
}

// "HH:MM" (24h) as the clock time a customer reads: "3:00 ص" / "3:00 AM".
export function clockTime(hhmm, lang) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(hhmm || ""));
  if (!m) return "";
  const h = Number(m[1]) % 24;
  const h12 = h % 12 || 12;
  const suffix = lang === "en" ? (h < 12 ? "AM" : "PM") : (h < 12 ? "ص" : "م");
  return h12 + ":" + m[2] + " " + suffix;
}

// Payment methods the restaurant accepts, as the short icon keys the card draws.
export function payMethods(r) {
  const out = [];
  if (r && r.accepts_cash === true) out.push("cash");
  if (r && r.accepts_card === true) out.push("card");
  if (r && r.accepts_wallet === true) out.push("wallet");
  return out;
}

// The restaurant's own minimum order (items only). Null when it did not set one.
export function minOrder(r) {
  const n = Number(r && r.min_order);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// What the admin sets for delivery on the store, as the API sends it inside `restaurant`:
// whether the store delivers at all, the base fee, the per-km fee and the max distance.
// A store that does not deliver is pickup only: no fee pill and no delivery option.
export function deliverySettings(r) {
  const num = (v) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
  return {
    enabled: !(r && r.accepts_delivery === false),
    baseFee: num(r && r.delivery_base_fee),
    perKm: num(r && r.delivery_per_km),
    maxKm: num(r && r.delivery_max_km),
  };
}

// How the delivery fee is built, for the note under the price: base + per-km × distance.
// Only when the store charges per km AND the parts add up to the fee the API will charge,
// so the customer never reads a breakdown that does not match the amount on the bill.
export function deliveryFeeNote(r, delivery) {
  const s = deliverySettings(r);
  const fee = delivery && delivery.fee != null ? Number(delivery.fee) : null;
  const km = delivery && delivery.distance_km != null ? Number(delivery.distance_km) : null;
  if (fee == null || s.baseFee == null || s.perKm == null || s.perKm <= 0 || km == null) return null;
  const calc = s.baseFee + s.perKm * km;
  if (Math.abs(calc - fee) > 0.5) return null;
  return { base: s.baseFee, perKm: s.perKm, km };
}

// How much of the store's minimum order the cart still needs (null when it is met or there is none).
export function minOrderGap(r, subtotal) {
  const min = minOrder(r);
  const s = Number(subtotal);
  if (min == null || !Number.isFinite(s) || s >= min) return null;
  return { min, missing: Math.round((min - s) * 100) / 100 };
}

// The delivery fee a home card shows: the API's final fee for the customer's point, and when that is
// missing the store's own price (flat base, or base + per-km × the distance the API sent). Null when the
// store does not deliver at all, so a pickup-only store never shows a delivery price.
export function cardDeliveryFee(r) {
  const s = deliverySettings(r);
  if (!s.enabled) return null;
  if (r && r.delivery_fee != null && Number.isFinite(Number(r.delivery_fee))) return Number(r.delivery_fee);
  if (s.baseFee == null) return null;
  if (s.perKm == null || s.perKm <= 0) return s.baseFee;
  const km = Number(r && r.distance_km);
  return Number.isFinite(km) ? Math.round((s.baseFee + s.perKm * km) * 100) / 100 : null;
}
