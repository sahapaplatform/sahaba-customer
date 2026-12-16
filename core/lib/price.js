// Discounts: the API sends the normal price ("price" / "base_price") and, when a discount applies, the
// lower "sale_price". The server prices every order itself, so this is only what is shown and the cart estimate.
export const eff = (price, sale) => (sale != null && Number(sale) < Number(price) ? Number(sale) : Number(price || 0));
export const hasSale = (price, sale) => sale != null && Number(sale) < Number(price);

// Cheapest way to buy an item: { now, was } where was is the normal price of that same choice (null when not discounted).
export function itemFrom(it) {
  if (it.pricing_mode === "variants" && it.variants && it.variants.length) {
    let best = null;
    for (const v of it.variants) {
      const now = eff(v.price, v.sale_price);
      if (!best || now < best.now) best = { now, was: hasSale(v.price, v.sale_price) ? Number(v.price) : null };
    }
    return best;
  }
  const now = eff(it.base_price, it.sale_price);
  return { now, was: hasSale(it.base_price, it.sale_price) ? Number(it.base_price) : null };
}

// مجموعة إضافات «إجباري»: الخادم بيبعت عدد الاختيارات المطلوبة على المجموعة (min_select)،
// ولو الحقل مش موجود المجموعة اختيارية. القاعدة في مكان واحد عشان الشيت والسلة والاختبارات
// يحكموا بنفس الحكم — قبل كده الشيت كان بيكتب «اختياري» على كل مجموعة ومابيتحققش من أي حد.
export const groupMin = (g) => {
  const raw = g && (g.min_select != null ? g.min_select : g.is_required ? 1 : 0);
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

// العدد المطلوب على المجموعة (نفس groupMin بس باسم أوضح للعرض)
export const groupNeed = (g) => groupMin(g);

// تقدّم الاختيار في مجموعة: { need, have, done, left }
export function groupProgress(g, mods = []) {
  const chosen = new Set(Array.isArray(mods) ? mods : []);
  const need = groupMin(g);
  const have = ((g && g.options) || []).filter((o) => chosen.has(o.id)).length;
  return { need, have, done: need > 0 && have >= need, left: Math.max(0, need - have) };
}

// المجموعات الإجبارية اللي لسه مكمّلتش: [{ group, need, have }]
export function missingGroups(item, mods = []) {
  const chosen = new Set(Array.isArray(mods) ? mods : []);
  return ((item && item.modifier_groups) || [])
    .map((g) => ({ group: g, need: groupMin(g), have: (g.options || []).filter((o) => chosen.has(o.id)).length }))
    .filter((x) => x.need > 0 && x.have < x.need);
}

// زر «أضف للسلة» في شيت الصنف: الصنف اللي بيتسعّر بالحجم مفيش له سعر واحد قبل ما العميل يختار،
// فالسعر اللي بيظهر على الزر قبل الاختيار كان «٠ ج.م». القاعدة هنا: needSize يعني لسه لازم يختار،
// و missing يعني فيه مجموعة إجبارية لسه، و ready يعني الزر جاهز ويظهر السعر.
// بتتستخدم في الشيت وفي السلة (بطاقة المنيو) وفي الاختبارات.
export const addState = (item, variantId, mods = []) => {
  const needSize = !!(item && item.pricing_mode === "variants" && (item.variants || []).length > 0);
  const missing = missingGroups(item, mods);
  return { needSize, missing, ready: (!needSize || !!variantId) && missing.length === 0 };
};

// Current unit price of a saved cart line from the live menu (so a discount added or removed shows in the cart at once).
export function lineUnit(menu, l) {
  for (const c of menu.categories || []) {
    for (const it of c.items || []) {
      if (it.id !== l.item_id) continue;
      let base;
      if (l.variant_id) {
        const v = (it.variants || []).find((x) => x.id === l.variant_id);
        if (!v) return null;
        base = eff(v.price, v.sale_price);
      } else base = eff(it.base_price, it.sale_price);
      const opts = {};
      (it.modifier_groups || []).forEach((g) => g.options.forEach((o) => (opts[o.id] = o)));
      let extra = 0;
      for (const id of l.mods || []) { if (!opts[id]) return null; extra += Number(opts[id].price || 0); }
      return Math.round((base + extra) * 100) / 100;
    }
  }
  return null;
}

import { chipStyle, hexToRgba } from "./chip.js";
// the admin can pick the discount badge colors; empty means the default lime badge from the stylesheet
export function discStyle(d) {
  return chipStyle({ bg: d && d.badge_color, fg: d && d.text_color });
}


// color of the new-price highlight: the discount badge color (with its opacity); empty means the default lime
export function discHighlight(d) {
  return hexToRgba(d && d.badge_color);
}
