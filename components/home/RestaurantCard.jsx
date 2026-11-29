"use client";
import { discStyle } from "../../lib/price";
import Link from "next/link";
import { img } from "../../lib/api";
import { money } from "../../lib/i18n";
import { nameParts } from "../../lib/nameparts";
import { splitCats } from "../../lib/cats";
import { branchChip } from "../../lib/chip";

// One restaurant row in the home list (RTL): a rounded square cover tile on the right with the logo
// as a small white box on its top corner, the badge in its own slot between the tile and the text,
// and the details stacked beside it, aligned to the right edge: the name in the display font (two
// lines max, never cut mid-word), one meta line (time • fee • cuisine), then branch/area.
// Only fields that exist in the data are shown.
function badgeOf(r, t, lang) {
  const customText = (lang === "ar" ? (r.badge_text_ar || r.badge_text_en) : (r.badge_text_en || r.badge_text_ar)) || "";
  if (!customText && !r.is_new) return null;
  const bg = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(r.badge_color || "") ? r.badge_color : null;
  let style;
  if (bg) {
    const [R, G, B] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
    const a = bg.length === 9 ? parseInt(bg.slice(7, 9), 16) / 255 : 1;
    const [bR, bG, bB] = [R, G, B].map((c) => c * a + 255 * (1 - a));
    style = { background: `rgba(${R},${G},${B},${a.toFixed(3)})`, color: (bR * 299 + bG * 587 + bB * 114) / 1000 > 160 ? "#222" : "#fff" };
  }
  return { text: customText || t("new_badge"), style };
}

export default function RestaurantCard({ r, t, lang }) {
  const badge = badgeOf(r, t, lang || "ar");
  // every active discount on the restaurant, shown side by side; the API sends the list in "discounts"
  // and keeps the single best one in "discount" for older screens
  const discs = (Array.isArray(r.discounts) && r.discounts.length ? r.discounts : (r.discount ? [r.discount] : []))
    .map((d) => ({ d, text: ((lang === "en" ? d.text_en : d.text_ar) || d.text_ar || d.text_en || "") }))
    .filter((x) => x.text);
  const cuisines = splitCats(r.cuisine);
  const kind = cuisines.length ? cuisines.join("، ") : (r.store_type || "");
  const dMin = Number(r.delivery_time_min), dMax = Number(r.delivery_time_max);
  const hasTime = r.delivery_time_min != null && r.delivery_time_max != null && dMin > 0 && dMax >= dMin;
  const range = hasTime ? (dMin === dMax ? String(dMin) : dMin + "-" + dMax) : "";
  const fee = r.delivery_fee != null ? money(r.delivery_fee, t)
    : r.delivery_fee_from != null ? money(r.delivery_fee_from, t) : "";
  const place = [r.area_name || r.district_name, r.governorate_name].filter(Boolean).join(" · ");
  const chip = branchChip(r, lang || "ar");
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
          {badge ? <span className="rc-badge" style={badge.style}>{badge.text}</span> : null}
          <h3 className="rc-name"><span className="rc-nm">{parts.map((x, i) => <span key={i}>{i > 0 ? <span className="rc-amp"> &amp;&nbsp;</span> : null}<bdi>{x}</bdi></span>)}</span></h3>
        </div>
        {(hasTime || fee) ? (
          <div className="rc-row rc-meta">
            {fee ? <span className="rc-it" title={t("delivery_from")}><svg className="rc-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="5.5" cy="16.5" r="3"/><circle cx="18.5" cy="16.5" r="3"/><path d="M5.5 16.5l3-6h5l2 6M8.5 10.5l-1-2.5H5M13.5 10.5l1.5-4h2.5"/></svg>{fee}</span> : null}
            {hasTime ? <span className="rc-it" title={t("delivery_time")}><svg className="rc-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span className="num-ltr">{range}</span></span> : null}
          </div>
        ) : null}
        {kind ? <div className="rc-row rc-kind"><span className="rc-it">{kind}</span></div> : null}
        {discs.length ? <div className={"rc-disc" + (discs.length > 1 ? " multi" : "")}>{discs.map((x, i) => <span key={i} title={x.text} style={discStyle(x.d)}>{x.text}</span>)}</div> : null}
        {(chip.text || place) ? (
          <div className="rc-row rc-sub">
            {chip.text ? <span className="rc-branch" style={chip.style}>{chip.text}</span> : null}
            {place ? <span className="rc-place">{place}</span> : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
