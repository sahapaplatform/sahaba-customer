"use client";
import Link from "next/link";
import { img } from "../../lib/api";
import { nameParts } from "../../lib/nameparts";

// كارت المتجر المميز جوه بلوك الإعلانات: غلاف + لوجو + اسم + وقت التوصيل.
// نفس بيانات /restaurants بالظبط (البلوك بياخد الصف الكامل من القايمة اللى العميل شايفها)،
// فمفيش أى حقل جديد بيتحسب هنا.
export default function AdCard({ r, t, lang, onPick }) {
  const open = !!r.is_open_for_orders;
  const dMin = Number(r.delivery_time_min), dMax = Number(r.delivery_time_max);
  const hasTime = r.delivery_time_min != null && r.delivery_time_max != null && dMin > 0 && dMax >= dMin;
  const range = hasTime ? (dMin === dMax ? String(dMin) : dMin + "-" + dMax) : "";
  const parts = nameParts(r.name);
  return (
    <Link href={"/" + r.slug} prefetch className={"ad-card" + (open ? "" : " ad-off")} onClick={() => { if (onPick) onPick(); }}>
      <div className="ad-cover">
        {/* غلاف -> لوجو بديل -> أول حرف. مفيش مستطيل فاضى فى أى حالة. */}
        {r.cover_url ? (
          <img src={img(r.cover_url, 400)} alt="" loading="lazy" />
        ) : r.logo_url ? (
          <span className="ad-cover-logo"><img src={img(r.logo_url, 400)} alt="" loading="lazy" /></span>
        ) : (
          <span className="ad-cover-init" aria-hidden="true">{r.name.slice(0, 1)}</span>
        )}
        {open ? null : <span className="ad-status">{t("card_closed")}</span>}
        {r.cover_url && r.logo_url ? <span className="ad-logo"><img src={img(r.logo_url, 128)} alt="" loading="lazy" /></span> : null}
      </div>
      <div className="ad-name">
        {parts.map((x, i) => (
          <span key={i}>{i > 0 ? <span className="ad-amp"> &amp;&nbsp;</span> : null}<bdi>{x}</bdi></span>
        ))}
      </div>
      {hasTime ? <div className="ad-meta"><span className="num-ltr">{range}</span> {t("mins")}</div> : null}
    </Link>
  );
}
