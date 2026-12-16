// سطر الصنف في صفحة الطلب: السعر المعروض لازم يساوي (سعر الوحدة × الكمية) + الإضافات.
// عيب ١٦ ديسمبر ٢٠٢٦ (طلب #540): السطر طلع 95 والإضافة مش محسوبة، لأن order_items.total_price
// بيتخزن = سعر الوحدة × الكمية بس، والإضافات في جدول تاني (order_item_modifiers). الأرقام كانت
// مش جمع بعضها، فالعميل شك إنه اتحسب غلط.
export function lineTotal(line) {
  const qty = Number(line && line.quantity) || 0;
  const base = Number(line && line.total_price) || 0;
  const mods = Array.isArray(line && line.modifiers) ? line.modifiers : [];
  const perUnit = mods.reduce((s, m) => s + (Number(m && m.price) || 0), 0);
  return Math.round((base + perUnit * qty) * 100) / 100;
}

// سطر الإضافة: الاسم + سعرها للوحدة لو مش صفر
export function modLabel(m) {
  const name = (m && m.name) || "";
  const price = Number(m && m.price) || 0;
  return price > 0 ? name + " (+" + price + ")" : name;
}
