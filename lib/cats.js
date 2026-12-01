// سطر تصنيفات الأكل بتاع المطعم: المصدر الوحيد هو تصنيفات الأكل اللي الأدمن بيختارها للمطعم
// (مش سطر الكوزين الحر ومش أقسام المنيو). بيستخدمه كارت القايمة وهيدر صفحة المطعم، فالاتنين
// بيطلعوا نفس الكلام بالظبط. مفيش تصنيفات = مفيش سطر خالص (زي الكارت).
export function foodCatNames(r, lang) {
  const fcats = Array.isArray(r?.food_category_names) ? r.food_category_names : [];
  return fcats.map((c) => (lang === "en" ? c.name_en || c.name_ar : c.name_ar || c.name_en)).filter(Boolean);
}
