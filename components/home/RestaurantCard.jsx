"use client";
import { img } from "../../lib/api";
import { money } from "../../lib/i18n";

// One restaurant row in the home list: name, type/cuisine, place, fee and open tag.
export default function RestaurantCard({ r, t }) {
  return (
    <article className="item" style={{ cursor: "pointer" }} onClick={() => (location.href = "/" + r.slug)}>
      <div className="body">
        <h3>{r.name}</h3>
        {(r.store_type || r.cuisine) && <div className="kind">{[r.store_type, r.cuisine].filter(Boolean).join(" · ")}</div>}
        <div className="desc">{[r.district_name, r.area_name, r.address].filter(Boolean).join(" · ")}</div>
        <div className="between" style={{ marginTop: "var(--sp-2)", flexWrap: "wrap", gap: "var(--sp-2)" }}>
          <div className="price" style={{ whiteSpace: "nowrap" }}>
            {r.delivery_fee != null ? `${t("delivery")} ${money(r.delivery_fee, t)}`
              : r.delivery_fee_from != null ? `${t("delivery_from")} ${money(r.delivery_fee_from, t)}`
              : ""}
          </div>
          <span className={"tag " + (r.is_open_for_orders ? "ok" : "bad")}>{r.is_open_for_orders ? t("open_now") : t("closed_now")}</span>
        </div>
      </div>
      {r.logo_url ? <img className="thumb" src={img(r.logo_url, 300)} alt="" loading="lazy" />
        : <div className="thumb ph">🍽️</div>}
    </article>
  );
}
