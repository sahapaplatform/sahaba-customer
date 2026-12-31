// نص الخصم الموحّد لكل الشاشات: شارة كارت الرئيسية وبطاقة العرض جوه صفحة المتجر.
// الوحدة جزء من النص مش زينة: نص جاي من لوحة التاجر من غير وحدة («خصم 20» / «خصم 100»)
// بيتصلّح من نوع الخصم وقيمته، فالعميل ما يشوفش رقم من غير % أو ج.م. النص اللي فيه وحدة
// أصلًا مايتغيّرش. عيب ٣١ ديسمبر ٢٠٢٦: بطاقات العروض كانت بتعرض «خصم 20» و«خصم 100» بلا وحدة
// بينما كارت الرئيسية بيعرضها صح — المنطق كان في card.js بس.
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
