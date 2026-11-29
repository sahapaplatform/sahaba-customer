"use client";
import { discStyle } from "../../lib/price";
import { branchChip } from "../../lib/chip";
import { img } from "../../lib/api";
import { money } from "../../lib/i18n";
import { nameParts } from "../../lib/nameparts";
import { splitCats } from "../../lib/cats";

// Cover + header card of a restaurant page: name, badge, cuisines, address,
// open pill (with optional branch), delivery-by, time and fee.
export default function RestaurantHeader({ r, zones0, t, lang }) {
  const chip = branchChip(r, lang || "ar");
  const customText = (lang === "ar" ? (r.badge_text_ar || r.badge_text_en) : (r.badge_text_en || r.badge_text_ar)) || "";
  let badge = null;
  if (customText || r.is_new) {
    // badge_color is #RRGGBB or #RRGGBBAA (AA = opacity set in the admin)
    const bg = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(r.badge_color || "") ? r.badge_color : null;
    let style;
    if (bg) {
      const [R, G, B] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
      const a = bg.length === 9 ? parseInt(bg.slice(7, 9), 16) / 255 : 1;
      // opacity applies to the background only; the text stays fully opaque, and dark/white is picked from the
      // background as it looks over the white card (color blended with white by its alpha)
      const [bR, bG, bB] = [R, G, B].map((c) => c * a + 255 * (1 - a));
      style = { background: `rgba(${R},${G},${B},${a.toFixed(3)})`, color: (bR * 299 + bG * 587 + bB * 114) / 1000 > 160 ? "#222" : "#fff", opacity: 1 };
    }
    badge = { text: customText || t("new_badge"), style };
  }
  const cuisines = splitCats(r.cuisine);
  const dMin = Number(r.delivery_time_min), dMax = Number(r.delivery_time_max);
  const hasTime = r.delivery_time_min != null && r.delivery_time_max != null && dMin > 0 && dMax >= dMin;
  return (
    <section className="rh">
      <div className="rh-cover">{(r.cover_url || r.logo_url) ? <img src={img(r.cover_url || r.logo_url, 900)} alt="" /> : null}</div>
      <div className="rh-card">
        <div className="rh-top">
          <div className="rh-logobox">
            <div className="rh-logo">{r.logo_url ? <img src={img(r.logo_url, 300)} alt="" /> : <span>{r.name.slice(0, 1)}</span>}</div>
            {chip.text ? <span className="rh-branch" title={chip.text} style={chip.style}>{chip.text}</span> : null}
          </div>
          <div className="rh-info">
            <h1 className="rh-title">{badge ? <span className="rh-new" style={badge.style}>{badge.text}</span> : null}<span className="rh-nm">{nameParts(r.name).map((x, i) => <span key={i}>{i > 0 ? " &\u00A0" : null}<bdi>{x}</bdi></span>)}</span></h1>
            {cuisines.length ? <div className="rh-cuis">{cuisines.map((c) => <span key={c}>{c}</span>)}</div> : null}
            {(r.address || r.district_name || r.area_name) ? <div className="rh-addr">{[r.area_name || r.district_name, r.governorate_name, r.address].filter(Boolean).join(" · ")}</div> : null}
            <div className="rh-pills">
              <span className={"rh-badge " + (r.is_open_for_orders ? "ok" : "bad")}><i />{r.is_open_for_orders ? t("open_now") : t("closed_now")}</span>
              {r.discount ? <span className="rh-disc" style={discStyle(r.discount)}>{(lang === "en" ? r.discount.text_en : r.discount.text_ar) || r.discount.text_ar}</span> : null}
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
