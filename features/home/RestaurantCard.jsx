"use client";
import { discStyle } from "../../core/lib/price";
import Link from "next/link";
import { img } from "../../core/lib/api";
import { money } from "../../core/lib/i18n";
import { nameParts } from "../../core/lib/nameparts";
import { adChip, branchLabel, nameBadge, planBadge } from "../../core/lib/chip";
import { cardDeliveryFee, clockTime, deliverySettings, discountBadges, openingAt } from "../../core/lib/card";
import { foodCatNames } from "../../core/lib/cats";

// One restaurant row in the home list (RTL): a rounded square cover tile on the right with the logo
// as a small white box on its top corner, and the details stacked beside it. Every row starts at the
// same right edge: the name first with the badge at the far left end of its row, then one meta line
// (time • fee), food categories, discounts (one sideways-scrolling row), then branch/area. Payment methods,
// minimum order and closing time live on the restaurant page only. A closed store inside the 2h
// pre-opening window shows "يفتح في الساعة" INSTEAD of "مغلق" on the tile (opens_at from the API). Rows that are wider
// than the card scroll horizontally (hidden scrollbar) instead of being cut. Only fields that exist
// in the data are shown.

// variant="row" (الافتراضى) = كارت القايمة العادى. variant="compact" = نفس الكارت مصغّر
// لبلوك الإعلانات: نفس البيانات ونفس المكوّن، بس من غير شارات ولا تصنيفات ولا خصومات ولا منطقة.
export default function RestaurantCard({ r, t, lang, variant = "row", onPick }) {
  const badge = nameBadge(r, t, lang || "ar");
  const plan = planBadge(r, lang || "ar");
  // every active discount on the restaurant, shown side by side; the API sends the list in "discounts"
  // and keeps the single best one in "discount" for older screens
  // every discount, side by side in one row that scrolls sideways; no "+N" chip
  const { list: discs } = discountBadges(r, lang, Infinity);
  // سطر النوع على الكارت = تصنيفات الأكل من الأدمن بس (نفس السطر اللي في هيدر صفحة المطعم،
  // القاعدة في foodCatNames). مفيش رجوع لكوزين ولا لنوع المتجر، ولو مفيش تصنيفات مفيش سطر خالص
  const kind = foodCatNames(r, lang).join("، ");
  // المتجر اللي مش بيوصّل (accepts_delivery=false) كارت القايمة مايعرضلوش سعر توصيل ولا وقت توصيل،
  // وبيكتب عليه «استلام من المكان فقط» بدلهم — سواء المتجر استلام بس من الأصل أو حيّه/محافظته مقفولة.
  // الرسوم نفسها بتتقرا من رد الـ API (delivery_fee النهائي لموقع العميل) من غير أي رقم مثبّت في الكود.
  const delivers = deliverySettings(r).enabled;
  const dMin = Number(r.delivery_time_min), dMax = Number(r.delivery_time_max);
  const hasTime = delivers && r.delivery_time_min != null && r.delivery_time_max != null && dMin > 0 && dMax >= dMin;
  const range = hasTime ? (dMin === dMax ? String(dMin) : dMin + "-" + dMax) : "";
  const feeNum = cardDeliveryFee(r);
  const fee = feeNum != null ? money(feeNum, t) : "";
  const placeParts = [r.area_name, r.governorate_name].filter(Boolean);
  const place = placeParts.join(" · ");
  const chip = adChip(r, lang || "ar");
  const branch = branchLabel(r);
  // the branch shows as its own chip next to the area, unless the area line already says it
  const showBranch = !!branch && !placeParts.some((p) => p.trim() === branch);
  const parts = nameParts(r.name);
  const compact = variant === "compact";
  const cover = r.cover_url || null;
  const open = !!r.is_open_for_orders;
  // busy is a data flag the API does not send yet: only "مشغول" when the field really arrives
  const busy = r.is_busy === true;
  const status = busy ? t("card_busy") : (!open ? t("card_closed") : null);
  // "يفتح في الساعة" مكان "مغلق" (مش معاها) جوه شباك الساعتين قبل الفتح؛ القاعدة سيرفر-سايد في opening_info
  const opensAt = (!open && !busy) ? openingAt(r) : null;
  return (
    <Link href={"/" + r.slug} prefetch className={"rc" + (compact ? " rc-compact" : "") + (open ? "" : " rc-off") + (busy ? " rc-busy" : "")} onClick={() => { if (onPick) onPick(); }}>
      <div className="rc-tile">
        {/* كارت الإعلان بيعرض الشعار بدل الغلاف (قرار أحمد ٧ ديسمبر)، والغلاف بديل لو مفيش شعار */}
        {compact ? (
          r.logo_url ? (
            <img className="rc-tile-logo" src={img(r.logo_url, 300)} alt="" loading="lazy" />
          ) : cover ? (
            <img src={img(cover, 400)} alt="" loading="lazy" />
          ) : (
            <div className="rc-tile-init" aria-hidden="true">{(r.name.replace(/^\s*\[[^\]]*\]\s*/, "").replace(/^[^\p{L}\p{N}]+/u, "") || r.name).slice(0, 1)}</div>
          )
        ) : cover ? (
          <img src={img(cover, 400)} alt="" loading="lazy" />
        ) : (
          <div className="rc-ph" aria-hidden="true" />
        )}
        {status ? <span className="rc-status">{opensAt ? <span>{t("opens_at_label")} <b className="num-ltr">{clockTime(opensAt, lang)}</b></span> : <span>{status}</span>}</span> : <div className="rc-logo">{r.logo_url ? <img src={img(r.logo_url, 128)} alt="" loading="lazy" /> : <span>{r.name.slice(0, 1)}</span>}</div>}
      </div>
      <div className="rc-info">
        <div className="rc-titlerow">
          <h3 className="rc-name"><span className="rc-nm"><span className="rc-nm-in">{parts.map((x, i) => <span key={i}>{i > 0 ? <span className="rc-amp"> &amp;&nbsp;</span> : null}<bdi>{x}</bdi></span>)}</span></span></h3>
          {badge ? <span className="rc-badge" style={badge.style}>{badge.text}</span> : null}
          {plan ? <span className="rc-badge rc-plan" style={plan.style}>{plan.text}</span> : null}
        </div>
        {kind && !compact ? <div className="rc-row rc-kind"><span className="rc-it">{kind}</span></div> : null}
        {(hasTime || fee) ? (
          <div className="rc-row rc-meta">
            {fee ? <span className="rc-it" title={t("delivery_fee_title")}><svg className="rc-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="5.5" cy="16.5" r="3"/><circle cx="18.5" cy="16.5" r="3"/><path d="M5.5 16.5l3-6h5l2 6M8.5 10.5l-1-2.5H5M13.5 10.5l1.5-4h2.5"/></svg>{fee}</span> : null}
            {hasTime ? <span className="rc-it" title={t("delivery_time")}><svg className="rc-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span className="num-ltr">{range}</span></span> : null}
          </div>
        ) : null}
        {discs.length ? (
          <div className={"rc-disc" + (discs.length > 1 ? " multi" : "")}>
            {discs.map((x, i) => <span key={i} title={x.text} style={discStyle(x.d)}>{x.text}</span>)}
          </div>
        ) : null}
        {(chip.text || showBranch || (!delivers && !compact) || (place && !compact)) ? (
          <div className="rc-row rc-sub">
            {/* المتجر اللي مش بيوصّل لنقطة العميل (حي/محافظة مقفولة، أو استلام بس من الأصل) بيفضل ظاهر
                ومكتوب عليه «استلام من المكان فقط» — القرار جاي من السيرفر في accepts_delivery. */}
            {!delivers && !compact ? <span className="rc-branch rc-pickup">{t("pickup_only")}</span> : null}
            {chip.text ? <span className="rc-branch" style={chip.style}>{chip.text}</span> : null}
            {showBranch ? <span className="rc-branch">{branch}</span> : null}
            {place && !compact ? <span className="rc-place">{place}</span> : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
