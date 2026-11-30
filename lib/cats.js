// The restaurant's category line is typed by hand in the admin, so splitting has to tolerate what
// people actually write. Commas always separate; a dot, dash or slash only separates when it stands
// apart from the words, so decimals (7.5), "7-Up" and "24/7" stay whole.
const KEY = (x) => x.normalize("NFKC").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/\s+/g, " ").trim().toLowerCase();

export const catKey = KEY;

// سطر تصنيفات الأكل بتاع المطعم: المصدر الوحيد هو تصنيفات الأكل اللي الأدمن بيختارها للمطعم
// (مش سطر الكوزين الحر ومش أقسام المنيو). بيستخدمه كارت القايمة وهيدر صفحة المطعم، فالاتنين
// بيطلعوا نفس الكلام بالظبط. مفيش تصنيفات = مفيش سطر خالص (زي الكارت).
export function foodCatNames(r, lang) {
  const fcats = Array.isArray(r?.food_category_names) ? r.food_category_names : [];
  return fcats.map((c) => (lang === "en" ? c.name_en || c.name_ar : c.name_ar || c.name_en)).filter(Boolean);
}

export function splitCats(raw) {
  const s = String(raw || "");
  const parts = [];
  let buf = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const prev = i > 0 ? s[i - 1] : "";
    const next = i + 1 < s.length ? s[i + 1] : "";
    const spaceBefore = prev === "" || /\s/.test(prev);
    const spaceAfter = next === "" || /\s/.test(next);
    let cut = false;
    if (c === "," || c === "،" || c === ";" || c === "؛") cut = true;
    else if (c === "." && /\s/.test(next)) cut = true;
    // the Arabic keyboard writes the dot as ٫ (U+066B) and the thousands mark as ٬ (U+066C):
    // those separate only when they stand apart from the words, so ٧٫٥ stays whole
    else if ((c === "٫" || c === "٬") && (spaceBefore || /\s/.test(next))) cut = true;
    else if ((c === "-" || c === "/") && (spaceBefore || /\s/.test(next))) cut = true;
    if (cut) { parts.push(buf); buf = ""; } else buf += c;
  }
  parts.push(buf);
  const seen = new Set();
  const out = [];
  for (const p of parts) {
    const v = p.replace(/\s+/g, " ").trim().replace(/\.+$/, "").trim();
    if (!v) continue;
    const k = KEY(v);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(v);
  }
  return out;
}
