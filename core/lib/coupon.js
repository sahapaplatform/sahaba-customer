// Coupon cards shown inside the restaurant page, above the menu. Pure logic (no React) so it can be tested.
// One card per active discount, in the order the API sent them. "funded_by" decides the logo on the card:
// "platform" = Sahaba's logo, anything else (including a missing value from an older API) = the restaurant's.

import { discountText } from "./discountText.js";

const money = (n, t) => Number(n).toLocaleString("en", { maximumFractionDigits: 2 }) + " " + t("egp");

export const PLATFORM_LOGO = "/logo-tile.png";

function cleanDate(iso, lang) {
  const t = Date.parse(iso || "");
  if (!Number.isFinite(t)) return "";
  try {
    return new Date(t).toLocaleDateString(lang === "en" ? "en-GB" : "ar-EG", { day: "numeric", month: "long", timeZone: "Africa/Cairo" });
  } catch { return ""; }
}

// The cards to draw: { title, sub, source, key }. "sub" is the condition line: what the discount covers
// (the whole menu or selected items) and, when the discount has an end date, "until <date>".
export function couponCards(r, lang, t) {
  const list = Array.isArray(r && r.discounts) ? r.discounts : [];
  return list.map((d, i) => {
    // نفس نص الشارة بالظبط (الوحدة تتضاف لو ناقصة) — مش نص الداتا الخام
    const title = discountText(d, lang);
    if (!title) return null;
    const scope = d.all_items ? t("coupon_all_menu") : t("coupon_some_items");
    const until = cleanDate(d.ends_at, lang);
    // condition line: "min order" and "max discount" when the discount has them
    const conds = [];
    if (Number(d.min_order_amount) > 0) conds.push(t("coupon_min") + " " + money(d.min_order_amount, t));
    if (Number(d.max_discount_amount) > 0) conds.push(t("coupon_max") + " " + money(d.max_discount_amount, t));
    return {
      key: i + ":" + title,
      title,
      sub: until ? scope + " • " + t("coupon_until") + " " + until : scope,
      cond: conds.join(" • "),
      source: d.funded_by === "platform" ? "platform" : "restaurant",
      accent: d.badge_color || "",
    };
  }).filter(Boolean);
}

// سطر «الخصم محتاج حد أدنى» في الإتمام. السيرفر بيبعت اسم العرض العربي بس (unmet.text_ar).
// عيب ١٥ ديسمبر ٢٠٢٦: في الواجهة الإنجليزية كان بيطلع «Discount خصم 50 على كلاسيك برجر applies when…»
// — عربي وإنجليزي ملزوقين. القاعدة: كل لغة بتشوف لغتها؛ الإنجليزي مابيشوفش عربي خالص.
export function discountNoteText(note, lang, t, money) {
  const n = note || {};
  // 2026-12-23: السيرفر بقى يبعت سبب جاهز (blocked_notes) لما العرض مايتطبقش على الحجم المختار.
  // النص هنا جملة كاملة، فبيتعرض زي ما هو بدل تركيب «بيتطبق لما طلبك يوصل».
  const ready = ((lang === "en" ? n.note_en || n.note_ar : n.note_ar || n.note_en) || "").trim();
  if (ready) return ready;
  const label = ((lang === "en" ? n.text_en : n.text_ar || n.text_en) || "").trim();
  const amount = Number(n.min_order_amount) > 0 ? money(Number(n.min_order_amount)) : "";
  const prefix = t("disc_needs_min");
  // اسم العرض اللي بيبدأ بكلمة «خصم» نفسه مايتكررش: «خصم خصم 50 على…» → «خصم 50 على…»
  const startsWithPrefix = label && label.toLowerCase().startsWith(prefix.trim().toLowerCase());
  const parts = startsWithPrefix ? [] : [prefix];
  if (label) parts.push(label);
  parts.push(t("disc_needs_min2"));
  if (amount) parts.push(amount);
  return parts.join(" ");
}
