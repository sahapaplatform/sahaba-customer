"use client";
import { img } from "../../core/lib/api";
import { money } from "../../core/lib/i18n";
import { itemFrom } from "../../core/lib/price";
import { ITEM_PH } from "../../core/lib/placeholder";

// One menu item row: name, description, price, and the thumbnail with the quantity control on it.
// Control states: round "+" while nothing of this item is in the cart, and the full stepper (− n +)
// from the moment it is in the cart. The stepper stays out — it used to collapse back to a round
// count badge two seconds after the last touch, so the customer reached for "+" and found a number
// with nothing to press (عيب ١٣ ديسمبر ٢٠٢٦). الكمية بتتغيّر من البطاقة على طول.
export default function MenuItemCard({ it, isOpen, t, qty = 0, onPick, onInc, onDec }) {
  const from = itemFrom(it);
  const off = it.is_available === false;
  // الـ"+" وقت إن مفيش حاجة في السلة: الأصناف اللي ليها أحجام/إضافات بتفتح شيت التفاصيل، والبسيطة بتتضاف
  const first = (e) => { e.stopPropagation(); if (!isOpen) return; onInc(it, true); };
  const inc = (e) => { e.stopPropagation(); onInc(it, false); };
  const dec = (e) => { e.stopPropagation(); onDec(it); };
  const mode = qty === 0 ? "plus" : "open";
  return (
    <article className={"item mi" + (off ? " off" : "")} style={off ? undefined : { cursor: "pointer" }} onClick={() => { if (!off) onPick(it); }}>
      <div className="body">
        <h3>{it.name}</h3>
        {it.description ? <div className="desc">{it.description}</div> : null}
        <div className="price">
          {it.pricing_mode === "variants" ? <span className="price-from">{t("from")} </span> : null}
          {from.was != null ? <span className="price-old">{money(from.was, t)}</span> : null}
          <span className={from.was != null ? "price-new" : undefined}>{money(from.now, t)}</span>
        </div>
      </div>
      <div className="thumbwrap">
        {it.image_url ? <img className="thumb" src={img(it.image_url, 400)} alt="" loading="lazy" decoding="async" />
          : <div className="thumb ph" aria-hidden="true">{ITEM_PH}</div>}
        {off ? <span className="soldout thumb-sold">{t("sold_out")}</span> : !isOpen ? null : (
          <div className={"qc " + mode} onClick={(e) => e.stopPropagation()} data-testid={"qc-" + it.id} data-qty={qty}>
            <button className="qc-btn qc-minus" aria-label="-" onClick={dec}>−</button>
            <button className="qc-num" aria-label={String(qty)} onClick={(e) => e.stopPropagation()}>{qty > 0 ? qty : "+"}</button>
            <button className="qc-btn qc-plus" aria-label={t("add")} onClick={inc}>+</button>
            {mode === "plus" ? <button className="qc-hit" aria-label={t("add")} onClick={first} /> : null}
          </div>
        )}
      </div>
    </article>
  );
}
