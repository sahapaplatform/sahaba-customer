"use client";
import { discStyle } from "../../lib/price";
import { adChip, branchLabel, nameBadge } from "../../lib/chip";
import { img } from "../../lib/api";
import { money } from "../../lib/i18n";
import { nameParts } from "../../lib/nameparts";
import { splitCats } from "../../lib/cats";

// Cover + header card of a restaurant page. Fixed top-to-bottom order inside the info column:
// name (one line, ellipsis), tags row (new/featured + discount, wraps), cuisines, address, open pill.
// Anything missing is simply not drawn, so nothing leaves a gap. Delivery-by, time and fee follow.
export default function RestaurantHeader({ r, zones0, t, lang }) {
  const chip = adChip(r, lang || "ar");
  const badge = nameBadge(r, t, lang || "ar");
  const branch = branchLabel(r);
  // the branch name is part of the address line here (the chip above the logo is the admin's ad)
  const addr = [...new Set([branch, r.area_name, r.governorate_name, r.address].filter(Boolean).map((x) => x.trim()))].join(" · ");
  const cuisines = splitCats(r.cuisine);
  const dMin = Number(r.delivery_time_min), dMax = Number(r.delivery_time_max);
  const hasTime = r.delivery_time_min != null && r.delivery_time_max != null && dMin > 0 && dMax >= dMin;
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
            {(badge || r.discount) ? (
              <div className="rh-tags">
                {badge ? <span className="rh-new" style={badge.style}>{badge.text}</span> : null}
                {r.discount ? <span className="rh-disc" style={discStyle(r.discount)}>{(lang === "en" ? r.discount.text_en : r.discount.text_ar) || r.discount.text_ar}</span> : null}
              </div>
            ) : null}
            {cuisines.length ? <div className="rh-cuis">{cuisines.map((c) => <span key={c}>{c}</span>)}</div> : null}
            {addr ? <div className="rh-addr">{addr}</div> : null}
            <div className="rh-pills">
              <span className={"rh-badge " + (r.is_open_for_orders ? "ok" : "bad")}><i />{r.is_open_for_orders ? t("open_now") : t("closed_now")}</span>
            </div>
          </div>
        </div>
        <div className="rh-meta">
          <div className="rh-by"><span aria-hidden="true">🛵</span><b>{t("delivery_by")}</b></div>
          {hasTime ? <div className="rh-time"><span aria-hidden="true">⏱</span><b><span className="num-ltr">{dMin === dMax ? dMin : dMin + "-" + dMax}</span> {t("mins")}</b></div> : null}
          <div className="rh-fee">{zones0.length ? <>{t("fee_from")} <b>{money(Math.min(...zones0.map((z) => Number(z.delivery_fee))), t)}</b></> : <b>{t("pickup_only")}</b>}</div>
        </div>
      </div>
    </section>
  );
}
