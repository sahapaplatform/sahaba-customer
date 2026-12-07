"use client";
// دايرة تصنيف واحدة: صورة أو حرف (أو صورة بس من غير نص) + اسم تحتها لو موجود.
// التصنيف ممكن يكون صورة بس، نص بس، أو الاتنين - ممنوع بطاقة فاضية (الأدمن بيمنع ده كمان).
export function CatFace({ c, name }) {
  return (
    <span className="fc-img" style={!c.image_url && c.color ? { background: c.color, borderColor: c.color } : undefined}>
      {c.image_url ? (
        <img src={c.image_url} alt={c.image_alt || name || ""} loading="lazy" />
      ) : name ? (
        <span className="fc-letter" aria-hidden="true">{[...name][0]}</span>
      ) : null}
    </span>
  );
}

export const catName = (c, lang) => (lang === "ar" ? c.name_ar || c.name_en : c.name_en || c.name_ar) || "";

// أيقونة "عرض الكل": شبكة مربعات صغيرة جوه دايرة
export function AllFace() {
  return (
    <span className="fc-img fc-all" aria-hidden="true">
      <span className="fc-dots"><i /><i /><i /><i /></span>
    </span>
  );
}

export function CatItem({ c, name, on, onPress }) {
  return (
    <button type="button" className={"fcat" + (on ? " on" : "")} onClick={onPress} aria-pressed={on}>
      <CatFace c={c} name={name} />
      {name ? <span className="fc-name">{name}</span> : null}
    </button>
  );
}
