"use client";
import { discStyle } from "../../lib/price";
import Link from "next/link";
import { img } from "../../lib/api";
import { money } from "../../lib/i18n";
import { nameParts } from "../../lib/nameparts";
import { adChip, branchLabel, nameBadge } from "../../lib/chip";
import { clockTime, closingSoon, discountBadges, minOrder, payMethods } from "../../lib/card";
import PayIcons from "../PayIcons";

// One restaurant row in the home list (RTL): a rounded square cover tile on the right with the logo
// as a small white box on its top corner, and the details stacked beside it. Every row starts at the
// same right edge: the name first with the badge at the far left end of its row, then one meta line
// (time • fee), cuisine, discounts, then branch/area, then a footer line with the payment methods,
// the minimum order and "closes at" when the working window is about to end. Rows that are wider
// than the card scroll horizontally (hidden scrollbar) instead of being cut. Only fields that exist
// in the data are shown.

export default function RestaurantCard({ r, t, lang }) {
  const badge = nameBadge(r, t, lang || "ar");
  // every active discount on the restaurant, shown side by side; the API sends the list in "discounts"
  // and keeps the single best one in "discount" for older screens
  // up to three badges; any more collapse into a "+N" chip so the row never grows without end
  const { list: discs, more } = discountBadges(r, lang);
  const min = minOrder(r);
  const closeAt = closingSoon(r);
  const pays = payMethods(r);
  // سطر النوع على الكارت = تصنيفات الأكل من الأدمن بس. مفيش رجوع لكوزين ولا لنوع المتجر
  // (نوع المتجر مؤجل ومش بيتعرض للعميل، والكوزين سطر صفحة المنيو بس)، ولو مفيش تصنيفات مفيش سطر خالص
  const fcats = Array.isArray(r.food_category_names) ? r.food_category_names : [];
  const fcatNames = fcats.map((c) => (lang === "en" ? c.name_en || c.name_ar : c.name_ar || c.name_en)).filter(Boolean);
  const kind = fcatNames.join("، ");
  const dMin = Number(r.delivery_time_min), dMax = Number(r.delivery_time_max);
  const hasTime = r.delivery_time_min != null && r.delivery_time_max != null && dMin > 0 && dMax >= dMin;
  const range = hasTime ? (dMin === dMax ? String(dMin) : dMin + "-" + dMax) : "";
  // التوصيل بالظبط بيتحدد لما العميل يختار منطقته في الشيك أوت؛ قبل كده بنكتب "يبدأ من"
  // بدل رقم يبان نهائي وهو أرخص سعر في المحافظة
  const fee = r.delivery_fee != null ? money(r.delivery_fee, t)
    : r.delivery_fee_from != null ? t("from") + " " + money(r.delivery_fee_from, t) : "";
  const placeParts = [r.area_name, r.governorate_name].filter(Boolean);
  const place = placeParts.join(" · ");
  const chip = adChip(r, lang || "ar");
  const branch = branchLabel(r);
  // the branch shows as its own chip next to the area, unless the area line already says it
  const showBranch = !!branch && !placeParts.some((p) => p.trim() === branch);
  const parts = nameParts(r.name);
  const cover = r.cover_url || null;
  const open = !!r.is_open_for_orders;
  // busy is a data flag the API does not send yet: only "مشغول" when the field really arrives
  const busy = r.is_busy === true;
  const status = busy ? t("card_busy") : (!open ? t("card_closed") : null);
  return (
    <Link href={"/" + r.slug} prefetch className={"rc" + (open ? "" : " rc-off") + (busy ? " rc-busy" : "")}>
      <div className="rc-tile">
        {cover ? <img src={img(cover, 400)} alt="" loading="lazy" /> : <div className="rc-ph" aria-hidden="true" />}
        {status ? <span className="rc-status">{status}</span> : <div className="rc-logo">{r.logo_url ? <img src={img(r.logo_url, 128)} alt="" loading="lazy" /> : <span>{r.name.slice(0, 1)}</span>}</div>}
      </div>
      <div className="rc-info">
        <div className="rc-titlerow">
          <h3 className="rc-name"><span className="rc-nm"><span className="rc-nm-in">{parts.map((x, i) => <span key={i}>{i > 0 ? <span className="rc-amp"> &amp;&nbsp;</span> : null}<bdi>{x}</bdi></span>)}</span></span></h3>
          {badge ? <span className="rc-badge" style={badge.style}>{badge.text}</span> : null}
        </div>
        {kind ? <div className="rc-row rc-kind"><span className="rc-it">{kind}</span></div> : null}
        {(hasTime || fee) ? (
          <div className="rc-row rc-meta">
            {fee ? <span className="rc-it" title={t("delivery_from")}><svg className="rc-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="5.5" cy="16.5" r="3"/><circle cx="18.5" cy="16.5" r="3"/><path d="M5.5 16.5l3-6h5l2 6M8.5 10.5l-1-2.5H5M13.5 10.5l1.5-4h2.5"/></svg>{fee}</span> : null}
            {hasTime ? <span className="rc-it" title={t("delivery_time")}><svg className="rc-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span className="num-ltr">{range}</span></span> : null}
          </div>
        ) : null}
        {(discs.length || more) ? (
          <div className={"rc-disc" + (discs.length > 1 ? " multi" : "")}>
            {discs.map((x, i) => <span key={i} title={x.text} style={discStyle(x.d)}>{x.text}</span>)}
            {more ? <span className="rc-disc-more" title={t("more_disc")}>+{more}</span> : null}
          </div>
        ) : null}
        {(chip.text || showBranch || place) ? (
          <div className="rc-row rc-sub">
            {chip.text ? <span className="rc-branch" style={chip.style}>{chip.text}</span> : null}
            {showBranch ? <span className="rc-branch">{branch}</span> : null}
            {place ? <span className="rc-place">{place}</span> : null}
          </div>
        ) : null}
        {(pays.length || min || closeAt) ? (
          <div className="rc-row rc-foot">
            <PayIcons r={r} t={t} />
            {min ? <span className="rc-it rc-min">{t("min_order")} <b className="num-ltr">{money(min, t)}</b></span> : null}
            {closeAt ? <span className="rc-it rc-close">{t("closes_soon")} <b className="num-ltr">{clockTime(closeAt, lang)}</b></span> : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
