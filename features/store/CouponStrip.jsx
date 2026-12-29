"use client";
import { couponCards, PLATFORM_LOGO } from "../../core/lib/coupon";
import { img } from "../../core/lib/api";
import { nameInitial } from "../../core/lib/nameparts";

// Ticket-style discount cards above the menu. One card per active discount; with more than one the strip
// scrolls sideways and the next card peeks in. The logo on the side says who gives the discount:
// the restaurant's own logo, or Sahaba's logo for a platform discount.
export default function CouponStrip({ r, lang, t }) {
  const cards = couponCards(r, lang || "ar", t);
  if (!cards.length) return null;
  return (
    <section className={"coupons" + (cards.length === 1 ? " one" : "")} aria-label={t("coupons_label")}>
      <div className="coupons-row">
        {cards.map((c) => (
          <article key={c.key} className={"coupon " + c.source}>
            <div className="cp-logo">
              {c.source === "platform"
                ? <img src={PLATFORM_LOGO} alt={t("coupon_by_platform")} />
                : (r.logo_url ? <img src={img(r.logo_url, 120)} alt={r.name} /> : <span>{nameInitial(r.name)}</span>)}
            </div>
            <div className="cp-txt">
              <b className="cp-title">{c.title}</b>
              {c.cond ? <span className="cp-cond">{c.cond}</span> : null}
              <span className="cp-sub">{c.sub}</span>
              {/* التمويل مش الإنشاء: «ممول من سحابة» أو «ممول من المتجر» — نفس مفردات لوحة التاجر */}
              <span className="cp-by">{c.source === "platform" ? t("coupon_by_platform") : t("coupon_by_store")}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
