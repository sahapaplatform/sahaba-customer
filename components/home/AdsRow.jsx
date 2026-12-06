"use client";
import RestaurantCard from "./RestaurantCard";

// بلوك المتاجر المميزة: شريط أفقى بـ٣ صفوف (قرار أحمد ٥:١٣) — بيتسحب أفقيًا، ٣ كروت فى العمود.
// الكارت نفسه هو كارت المتجر العادى بـ variant="compact" — مفيش نسخة تانية من الكود.
// السقف ١٨ = ٣ صفوف × ٦ أعمدة. الـRTL بيتعامل مع اتجاه السحب تلقائيًا (البداية من اليمين).
// items = [{ campaign_id, r }] بترتيب العدالة اللى راجع من السيرفر (الأقل ظهوراً الأول).
const MAX = 18;
// سطر الوصف تحت العنوان (زى الفيديو المرجعى). نص ثابت لحد ما يتحوّل لإعداد فى الأدمن.
const SUBTITLE = "أفضل المطاعم وأفضل خدمة توصيل";

export default function AdsRow({ items, t, lang, onPick, repeat, title }) {
  if (!items || !items.length) return null;
  const shown = items.slice(0, MAX);
  return (
    <div className={"ads-block" + (repeat ? " ads-repeat" : "")}>
      {/* العنوان جاى من إعدادات الأدمن (ads.block_title). فاضى = بلوك من غير عنوان، مش نص فاضى. */}
      {!repeat && title ? (
        <div className="ads-head">
          <span className="ads-tag">{title}</span>
          <span className="ads-sub">{SUBTITLE}</span>
        </div>
      ) : null}
      <div className="ads-grid">
        {shown.map((x) => (
          <RestaurantCard
            key={x.campaign_id}
            r={x.r}
            t={t}
            lang={lang}
            variant="compact"
            onPick={() => { if (onPick) onPick(x.campaign_id); }}
          />
        ))}
      </div>
    </div>
  );
}
