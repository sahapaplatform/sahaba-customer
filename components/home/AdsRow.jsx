"use client";
import { useEffect, useRef } from "react";
import { dragScroll } from "../../lib/dragscroll";
import AdCard from "./AdCard";

// بلوك المتاجر المميزة: سطر أفقى بيتسحب زى التليبات.
// items = [{ campaign_id, r }] بترتيب العدالة اللى راجع من السيرفر (الأقل ظهوراً الأول).
// متجر واحد = مفيش بلوك خالص. اتنين = بيتعرضوا من غير سلايدر عشان ميبقاش سطر مكسور.
// مفيش بلوك هنا بيعمل أى طلب: لو مفيش بيانات الأب مش بيرسم المكوّن أصلاً.
export default function AdsRow({ items, t, lang, onPick, repeat, title }) {
  const ref = useRef(null);
  const slide = items.length >= 3;
  useEffect(() => {
    if (slide) dragScroll(ref.current);
  }, [slide, items.length]);
  if (items.length < 2) return null;
  return (
    <div className={"ads-block" + (repeat ? " ads-repeat" : "")}>
      {/* العنوان جاى من إعدادات الأدمن (ads.block_title). فاضى = بلوك من غير عنوان، مش نص فاضى. */}
      {!repeat && title ? <div className="ads-head"><span className="ads-tag">{title}</span></div> : null}
      <div className={"ads-row" + (slide ? "" : " ads-static")} ref={ref}>
        {items.map((x) => (
          <AdCard key={x.campaign_id} r={x.r} t={t} lang={lang} onPick={() => { if (onPick) onPick(x.campaign_id); }} />
        ))}
      </div>
    </div>
  );
}
