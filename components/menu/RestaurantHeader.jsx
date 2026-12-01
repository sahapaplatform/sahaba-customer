"use client";
import { discStyle } from "../../lib/price";
import { adChip, branchLabel, nameBadge, planBadge } from "../../lib/chip";
import { clockTime, closingSoon, discountBadges, minOrder, payMethods } from "../../lib/card";
import PayIcons from "../PayIcons";
import { img } from "../../lib/api";
import { money } from "../../lib/i18n";
import { nameParts } from "../../lib/nameparts";
import { foodCatNames } from "../../lib/cats";

// Cover + header card of a restaurant page. Fixed top-to-bottom order inside the info column:
// name (one line, ellipsis), tags row (new/featured + the discount badges, wraps), food categories,
// address, then the pills (open/closed, minimum order, "closes at" when it is about to).
// Anything missing is simply not drawn, so nothing leaves a gap. Delivery-by, time, fee and the
// payment methods follow.
export default function RestaurantHeader({ r, delivery, t, lang }) {
  const chip = adChip(r, lang || "ar");
  const badge = nameBadge(r, t, lang || "ar");
  const plan = planBadge(r, lang || "ar");
  const branch = branchLabel(r);
  // the branch name is part of the address line here (the chip above the logo is the admin's ad)
  const addr = [...new Set([branch, r.area_name, r.governorate_name, r.address].filter(Boolean).map((x) => x.trim()))].join(" · ");
  // نفس تصنيفات الأكل اللي على الكارت الخارجي بالظبط (من الأدمن، القاعدة في foodCatNames) -
  // مش سطر الكوزين الحر ولا أقسام المنيو، فالعميل بيشوف نفس التصنيفات بره وجوه
  const cuisines = foodCatNames(r, lang);
  // the same cap as the home card: three badges, then "+N"
  const { list: discs, more } = discountBadges(r, lang);
  const min = minOrder(r);
  const closeAt = closingSoon(r);
  const pays = payMethods(r);
  const dMin = Number(r.delivery_time_min), dMax = Number(r.delivery_time_max);
  const hasTime = r.delivery_time_min != null && r.delivery_time_max != null && dMin > 0 && dMax >= dMin;
  // the one final fee for this customer's point (the API computes it); no zones, no "from" price
  const feeText = !delivery ? null
    : delivery.fee != null ? <>{t("delivery_fee_is")} <b>{money(delivery.fee, t)}</b></>
    : delivery.pinned ? <b>{t("out_of_range_short")}</b> : <b>{t("pickup_only")}</b>;
  return (
    <section className="rh">
      <div className="rh-cover">{(r.cover_url || r.logo_url) ? <img src={img(r.cover_url || r.logo_url, 900)} alt="" fetchpriority="high" decoding="async" /> : null}</div>
      <div className="rh-card">
        <div className="rh-top">
          <div className="rh-logobox">
            <div className="rh-logo">{r.logo_url ? <img src={img(r.logo_url, 300)} alt="" /> : <span>{r.name.slice(0, 1)}</span>}</div>
            {chip.text ? <span className="rh-branch" title={chip.text} style={chip.style}>{chip.text}</span> : null}
          </div>
          <div className="rh-info">
            <h1 className="rh-title"><span className="rh-nm">{nameParts(r.name).map((x, i) => <span key={i}>{i > 0 ? " &\u00A0" : null}<bdi>{x}</bdi></span>)}</span></h1>
            {(badge || plan || discs.length || more) ? (
              <div className="rh-tags">
                {badge ? <span className="rh-new" style={badge.style}>{badge.text}</span> : null}
                {plan ? <span className="rh-new rh-plan" style={plan.style}>{plan.text}</span> : null}
                {discs.map((x, i) => <span key={i} className="rh-disc" style={discStyle(x.d)} title={x.text}>{x.text}</span>)}
                {more ? <span className="rh-disc rh-disc-more" title={t("more_disc")}>+{more}</span> : null}
              </div>
            ) : null}
            {cuisines.length ? <div className="rh-cuis">{cuisines.map((c) => <span key={c}>{c}</span>)}</div> : null}
            {addr ? <div className="rh-addr">{addr}</div> : null}
            <div className="rh-pills">
              <span className={"rh-badge " + (r.is_open_for_orders ? "ok" : "bad")}><i />{r.is_open_for_orders ? t("open_now") : t("closed_now")}</span>
              {min ? <span className="rh-fact">{t("min_order")} <b className="num-ltr">{money(min, t)}</b></span> : null}
              {closeAt ? <span className="rh-fact rh-soon">{t("closes_soon")} <b className="num-ltr">{clockTime(closeAt, lang)}</b></span> : null}
            </div>
          </div>
        </div>
        <div className="rh-meta">
          <div className="rh-by"><span aria-hidden="true">🛵</span><b>{t("delivery_by")}</b></div>
          {hasTime ? <div className="rh-time"><span aria-hidden="true">⏱</span><b><span className="num-ltr">{dMin === dMax ? dMin : dMin + "-" + dMax}</span> {t("mins")}</b></div> : null}
          <div className="rh-fee">{feeText}</div>
          {pays.length ? <PayIcons r={r} t={t} className="rh-pay" /> : null}
        </div>
      </div>
    </section>
  );
}
