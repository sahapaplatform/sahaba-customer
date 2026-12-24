// تنظيف السلة قبل أي اقتباس أو طلب.
// ٢٤ ديسمبر ٢٠٢٦: سلة قديمة في localStorage (من نسخة أقدم) ممكن يكون فيها سطر بـmenu_item_id فاضي
// أو كمية مش عدد صحيح. الخادم بيرمي استثناء في order_unit_prices وبيرجع بصمت أسعار أساسية من غير
// خصم — فالعميل يشوف رقمين مختلفين لنفس السلة. القاعدة: السلة اللي بتتبعت للخادم لازم تكون نظيفة،
// ولو شيلنا سطر بنقول للعميل.
export const MAX_QTY = 99;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (v) => typeof v === "string" && UUID_RE.test(v.trim());

// سطر سليم؟ بيرجّع السطر منظّف أو null لو مش صالح
export function cleanLine(l) {
  if (!l || typeof l !== "object") return null;
  const itemId = typeof l.item_id === "string" ? l.item_id.trim() : "";
  if (!isUuid(itemId)) return null;
  const qtyRaw = Number(l.qty);
  if (!Number.isFinite(qtyRaw) || !Number.isInteger(qtyRaw) || qtyRaw <= 0) return null;
  const unit = Number(l.unit);
  if (!Number.isFinite(unit) || unit < 0) return null;
  const mods = Array.isArray(l.mods) ? l.mods.filter(isUuid) : [];
  const variant = l.variant_id == null || l.variant_id === "" ? null : (isUuid(l.variant_id) ? l.variant_id : null);
  const qty = Math.min(qtyRaw, MAX_QTY);
  return {
    ...l,
    item_id: itemId,
    variant_id: variant,
    mods,
    mod_names: Array.isArray(l.mod_names) ? l.mod_names : [],
    qty,
    unit,
    key: typeof l.key === "string" && l.key ? l.key : itemId + "|" + (variant || "") + "|" + mods.join(",") + "|",
  };
}

// { cart, removed }: removed = عدد السطور اللي اتشالت أو اتصلّحت قيمتها
export function sanitizeCart(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const out = [];
  let removed = 0;
  for (const l of list) {
    const c = cleanLine(l);
    if (!c) { removed += 1; continue; }
    if (c.qty !== Number(l.qty)) removed += 1; // كمية اتحدّدت بالحد الأقصى
    out.push(c);
  }
  return { cart: out, removed };
}

// بنود الطلب زي ما الخادم بيستقبلها — من سلة منظّفة دايمًا (الاقتباس والطلب بيستخدموا نفس الدالة)
export const orderItems = (cart) =>
  sanitizeCart(cart).cart.map((l) => ({
    menu_item_id: l.item_id,
    variant_id: l.variant_id || undefined,
    quantity: l.qty,
    modifier_option_ids: l.mods,
    item_notes: l.notes || undefined,
  }));
