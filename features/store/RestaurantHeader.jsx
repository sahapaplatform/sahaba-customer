"use client";
import { discStyle } from "../../core/lib/price";
import { adChip, branchLabel, nameBadge, planBadge } from "../../core/lib/chip";
import { HEADER_CLOSING_MINUTES, clockTime, closingAt, deliveryFeeNote, deliverySettings, discountBadges, minOrder, payMethods } from "../../core/lib/card";
import PayIcons from "../../components/PayIcons";
import { img } from "../../core/lib/api";
import { money, num } from "../../core/lib/i18n";
import { samePoint } from "../../core/lib/point";
import { displayName, nameInitial, nameParts } from "../../core/lib/nameparts";
import { foodCatNames } from "../../core/lib/cats";

// Cover + header card of a restaurant page. The two-column header holds the name, tags,
// categories and address. The full-width pills row follows it, then a centered fulfillment row.
export default function RestaurantHeader({ r, delivery, point, menuPoint, t, lang }) {
  const chip = adChip(r, lang || "ar");
  const badge = nameBadge(r, t, lang || "ar");
  const plan = planBadge(r, lang || "ar");
  const branch = branchLabel(r);
  // the branch name is part of the address line here (the chip above the logo is the admin's ad)
  const addr = [...new Set([branch, r.area_name, r.governorate_name, r.address].filter(Boolean).map((x) => x.trim()))].join(" · ");
  // نفس تصنيفات الأكل اللي على الكارت الخارجي بالظبط (من الأدمن، القاعدة في foodCatNames) -
  // مش سطر الكوزين الحر ولا أقسام المنيو، فالعميل بيشوف نفس التصنيفات بره وجوه
  const cuisines = foodCatNames(r, lang);
  // discounts are drawn as coupon cards above the menu (CouponStrip), not as chips in this card
  const min = minOrder(r);
  // closing time sits at the top next to the badges, only in the last hour before closing,
  // always in the urgency color while it is up
  const closeTop = closingAt(r, HEADER_CLOSING_MINUTES);
  const pays = payMethods(r);
  const dMin = Number(r.delivery_time_min), dMax = Number(r.delivery_time_max);
  const hasTime = r.delivery_time_min != null && r.delivery_time_max != null && dMin > 0 && dMax >= dMin;
  // التوصيل بيتحكم فيه الأدمن من المتجر: accepts_delivery=false يعني المتجر استلام بس،
  // ومفيش رسوم توصيل تتعرض. الرسوم النهائية هي اللي الـ API بيحسبها لموقع العميل.
  const ds = deliverySettings(r);
  const feeNote = deliveryFeeNote(r, delivery);
  const feeTitle = feeNote
    ? t("delivery_fee_title") + ": " + money(feeNote.base, t) + " + " + money(feeNote.perKm, t) + " " + t("per_km") + " × " + num(feeNote.km) + " " + t("km")
    : t("delivery_fee_title");
  // ٢٩ ديسمبر ٢٠٢٦: رسم التوصيل في الترويسة لازم يكون لنفس نقطة السلة/الإتمام بالحرف.
  // الرد اللي جاي من /menu فيه `delivery` محسوب لنقطة معيّنة — بنعرضه بس لو دي نفس نقطة العميل
  // الحالية، ومفيش نقطة = «يُحسب عند تحديد موقعك» بدل رقم من نقطة تانية أو سطر مختفي.
  const hasPoint = !!point;
  const feeKnown = hasPoint && delivery != null && samePoint(menuPoint, point);
  const feeValue = feeKnown && delivery.fee != null ? Number(delivery.fee) : null;
  const feeText = !ds.enabled
    ? null
    : !hasPoint
      ? <span className="rh-feeq">{t("fee_at_location")}</span>
      : !feeKnown
        ? <span className="rh-feeq">{t("calculating")}</span>
        : feeValue == null
          ? <span className="rh-feeq">{t("out_of_range_short")}</span>
          : <span title={feeTitle}><span aria-hidden="true">🛵</span> <b>{money(feeValue, t)}</b></span>;
  return (
    <section className="rh">
      <div className="rh-cover">{(r.cover_url || r.logo_url) ? <img src={img(r.cover_url || r.logo_url, 900)} alt="" fetchpriority="high" decoding="async" /> : null}</div>
      <div className="rh-card">
        <div className="rh-top">
          <div className="rh-logobox">
            {chip.text ? <span className="rh-branch" title={chip.text} style={chip.style}>{chip.text}</span> : null}
            <div className="rh-logo">{r.logo_url ? <img src={img(r.logo_url, 300)} alt="" /> : <span>{nameInitial(r.name)}</span>}</div>
          </div>
          <div className="rh-info">
            <h1 className="rh-title"><span className="rh-nm">{nameParts(displayName(r.name)).map((x, i) => <span key={i}>{i > 0 ? " &\u00A0" : null}<bdi>{x}</bdi></span>)}</span></h1>
            {(badge || plan || closeTop) ? (
              <div className="rh-tags">
                {badge ? <span className="rh-new" style={badge.style}>{badge.text}</span> : null}
                {plan ? <span className="rh-new rh-plan" style={plan.style}>{plan.text}</span> : null}
                {closeTop ? <span className="rh-closeat soon">{t("closes_soon")} <b className="num-ltr">{clockTime(closeTop, lang)}</b></span> : null}
              </div>
            ) : null}
            {cuisines.length ? <div className="rh-cuis">{cuisines.map((c) => <span key={c}>{c}</span>)}</div> : null}
            {addr ? <div className="rh-addr">{addr}</div> : null}
          </div>
        </div>
        <div className="rh-pills">
          <span className={"rh-badge " + (r.is_open_for_orders ? "ok" : "bad")}><i />{r.is_open_for_orders ? t("open_now") : t("closed_now")}</span>
          {min ? <span className="rh-fact">{t("min_order")} <b className="num-ltr">{money(min, t)}</b></span> : null}
          {hasTime ? <span className="rh-fact"><span aria-hidden="true">⏱</span><b><span className="num-ltr">{dMin === dMax ? dMin : dMin + "-" + dMax}</span> {t("mins")}</b></span> : null}
        </div>
        <div className="rh-meta rh-meta1">
          <div className="rh-by">
            {ds.enabled
              ? <><span aria-hidden="true">🛵</span><b>{r.delivery_by === "sahaba" ? <>{t("delivery_by_prefix")} <img className="rh-sahaba-logo" src="/logo-horizontal.png" alt={t("brand")} /></> : t("delivery_by")}</b></>
              : <><span aria-hidden="true">🏬</span><b>{t("pickup_only")}</b></>}
          </div>
          {feeText ? <span className="rh-fact rh-feep">{feeText}</span> : null}
          {pays.length ? <PayIcons r={r} t={t} className="rh-pay" /> : null}
        </div>
      </div>
    </section>
  );
}
