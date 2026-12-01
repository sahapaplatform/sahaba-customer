// التصنيف الرئيسي (نوع المتجر) والتصنيف الفرعي (الدواير).
//
// القاعدة اللي اتفقنا عليها: كل متجر تحت تصنيف رئيسي واحد (مطاعم، ماركت، صيدلية،
// إلكترونيات، ملابس...)، وكل تصنيف فرعي (برجر، بيتزا، مشاوي...) تابع لتصنيف رئيسي
// واحد كمان. الأدمن هو اللي بيظبط الاتنين من لوحة الإدارة.
//
// الملف ده منطق خالص من غير React عشان يتختبر لوحده (tests/store-types.test.mjs).

export const typeName = (t, lang) =>
  (lang === "ar" ? t.name_ar || t.name_en : t.name_en || t.name_ar) || "";

// الأنواع المفعّلة بترتيب الأدمن. الـ API بيرجع المفعّل بس، والفلتر ده احتياط
// لو الصفحة جالها رد قديم من الكاش.
export const activeTypes = (types) =>
  Array.isArray(types) ? types.filter((t) => t && t.is_active !== false) : [];

// شريط التصنيف الرئيسي بيظهر لما يبقى فيه أكتر من نوع مفعّل.
// بنوع واحد (مطاعم بس) الشكل يفضل زي ما هو بالظبط: دواير من غير شريط فاضي.
export const showTypeBar = (types) => activeTypes(types).length > 1;

// النوع المختار: لو الاختيار اتقفل أو اتشال من الأدمن نرجع لأول نوع
export const pickType = (types, id) => {
  const on = activeTypes(types);
  return (on.find((t) => t.id === id) || on[0] || {}).id || "";
};

// متجر من غير نوع (بيانات قديمة) بيتحسب على أول نوع، عشان مايختفيش من القايمة
export const matchesType = (r, typeId, defaultId) =>
  !typeId || (r.store_type_id || defaultId) === typeId;

// دواير النوع المختار بس: التصنيف الفرعي بيتبع نوع واحد
export const catsInType = (cats, typeId) =>
  Array.isArray(cats) ? cats.filter((c) => !typeId || !c.store_type_id || c.store_type_id === typeId) : [];
