"use client";
import Link from "next/link";
import { img } from "../../lib/api";
import { money } from "../../lib/i18n";

// One restaurant row in the home list (RTL): a rounded square cover tile on the right with the
// logo as a small white box on its top corner, and the details stacked beside it, aligned to
// the right edge: name (+ badge), one meta line (time • fee • cuisine), then branch/area.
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

export default function RestaurantCard({ r, t, lang, view = "row" }) {
  const badge = badgeOf(r, t, lang || "ar");
  const cuisines = String(r.cuisine || "").split(/[,،]/).map((x) => x.trim()).filter(Boolean);
  const kind = cuisines.length ? cuisines.join("، ") : (r.store_type || "");
  const dMin = Number(r.delivery_time_min), dMax = Number(r.delivery_time_max);
  const hasTime = r.delivery_time_min != null && r.delivery_time_max != null && dMin > 0 && dMax >= dMin;
  const fee = r.delivery_fee != null ? money(r.delivery_fee, t)
    : r.delivery_fee_from != null ? `${t("delivery_from")} ${money(r.delivery_fee_from, t)}` : "";
  const place = [r.area_name || r.district_name, r.governorate_name].filter(Boolean).join(" · ");
  const cover = r.cover_url || null;
  const open = !!r.is_open_for_orders;
  const meta = [
    hasTime ? <span key="t">{dMin === dMax ? dMin : dMin + "-" + dMax} {t("mins")}</span> : null,
    fee ? <span key="f">{fee}</span> : null,
    kind ? <span key="k">{kind}</span> : null,
  ].filter(Boolean);
  if (view === "cover") {
    const details = [
      kind ? <span key="k">{kind}</span> : null,
      hasTime ? <span key="t">{dMin === dMax ? dMin : dMin + "-" + dMax} {t("mins")}</span> : null,
      fee ? <span key="f">{fee}</span> : null,
    ].filter(Boolean);
    return (
      <Link href={"/" + r.slug} prefetch className={"rcv" + (open ? "" : " rcv-off")}>
        <div className="rcv-cover">
          {cover ? <img src={img(cover, 700)} alt="" loading="lazy" /> : <div className="rcv-ph" aria-hidden="true" />}
          <span className={"rcv-open " + (open ? "ok" : "bad")}>{open ? t("open_now") : t("closed_now")}</span>
          <div className="rcv-logo">{r.logo_url ? <img src={img(r.logo_url, 200)} alt="" loading="lazy" /> : <span>{r.name.slice(0, 1)}</span>}</div>
        </div>
        <div className="rcv-body">
          <h3 className="rcv-name">
            <span className="rcv-nm">{r.name}</span>
            {badge ? <span className="rcv-badge" style={badge.style}>{badge.text}</span> : null}
          </h3>
          {details.length ? <div className="rcv-row">{details.map((d, i) => <span className="rcv-it" key={i}>{i > 0 ? <i className="rcv-dot" /> : null}{d}</span>)}</div> : null}
          {(r.branch_name || place) ? (
            <div className="rcv-row rcv-sub">
              {r.branch_name ? <span className="rcv-branch">{r.branch_name}</span> : null}
              {place ? <span className="rcv-place">{place}</span> : null}
            </div>
          ) : null}
        </div>
      </Link>
    );
  }
  return (
    <Link href={"/" + r.slug} prefetch className={"rc" + (open ? "" : " rc-off")}>
      <div className="rc-tile">
        {cover ? <img src={img(cover, 400)} alt="" loading="lazy" /> : <div className="rc-ph" aria-hidden="true" />}
        {!open ? <span className="rc-closed">{t("closed_now")}</span> : null}
        <div className="rc-logo">{r.logo_url ? <img src={img(r.logo_url, 128)} alt="" loading="lazy" /> : <span>{r.name.slice(0, 1)}</span>}</div>
      </div>
      <div className="rc-info">
        <h3 className="rc-name">
          <span className="rc-nm">{r.name}</span>
          {badge ? <span className="rc-badge" style={badge.style}>{badge.text}</span> : null}
        </h3>
        {meta.length ? <div className="rc-row">{meta.map((d, i) => <span className="rc-it" key={i}>{i > 0 ? <i className="rc-dot" /> : null}{d}</span>)}</div> : null}
        {(r.branch_name || place) ? (
          <div className="rc-row rc-sub">
            {r.branch_name ? <span className="rc-branch">{r.branch_name}</span> : null}
            {place ? <span className="rc-place">{place}</span> : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
