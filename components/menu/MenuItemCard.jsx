"use client";
import { img } from "../../lib/api";
import { money } from "../../lib/i18n";

// One menu item row: name, description, price, add button and thumbnail.
export default function MenuItemCard({ it, emoji, isOpen, t, onPick }) {
  const minPrice = it.pricing_mode === "variants" && it.variants?.length ? Math.min(...it.variants.map((v) => Number(v.price))) : Number(it.base_price || 0);
  const off = it.is_available === false;
  return (
    <article className={"item" + (off ? " off" : "")} style={off ? undefined : { cursor: "pointer" }} onClick={() => { if (!off) onPick(it); }}>
      <div className="body">
        <h3>{it.name}</h3>
        {it.description ? <div className="desc">{it.description}</div> : null}
        <div className="between" style={{ marginTop: "var(--sp-2)" }}>
          <div className="price">{it.pricing_mode === "variants" ? t("from") + " " + money(minPrice, t) : money(minPrice, t)}</div>
          {off ? <span className="soldout">{t("sold_out")}</span> : !isOpen ? null : (
            <button className="addbtn" aria-label={t("add")} disabled={!isOpen} onClick={(e) => { e.stopPropagation(); onPick(it); }}>+</button>
          )}
        </div>
      </div>
      {it.image_url ? <img className="thumb" src={img(it.image_url, 300)} alt="" loading="lazy" />
        : <div className="thumb ph">{emoji}</div>}
    </article>
  );
}
