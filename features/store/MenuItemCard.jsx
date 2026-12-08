"use client";
import { useEffect, useRef, useState } from "react";
import { img } from "../../core/lib/api";
import { money } from "../../core/lib/i18n";
import { itemFrom } from "../../core/lib/price";
import { ITEM_PH } from "../../core/lib/placeholder";

// One menu item row: name, description, price, and the thumbnail with the quantity control on it.
// Control states: round "+" (nothing in cart) -> pill stepper (just touched) -> round count badge (after 2s idle).
export default function MenuItemCard({ it, isOpen, t, qty = 0, onPick, onInc, onDec }) {
  const from = itemFrom(it);
  const off = it.is_available === false;
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const arm = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 2000);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  // every path that raises the count (simple add, stepper, or the options sheet) opens the stepper, then it collapses
  const prev = useRef(qty);
  useEffect(() => {
    if (qty === 0) { clearTimeout(timer.current); setOpen(false); }
    else if (qty > prev.current) { setOpen(true); arm(); }
    prev.current = qty;
  }, [qty]);
  // the "+" while nothing is in the cart: items with sizes/extras open the detail sheet, simple items add one
  const first = (e) => { e.stopPropagation(); if (!isOpen) return; if (onInc(it, true)) { setOpen(true); arm(); } };
  const inc = (e) => { e.stopPropagation(); onInc(it, false); arm(); };
  const dec = (e) => { e.stopPropagation(); onDec(it); arm(); };
  const badge = (e) => { e.stopPropagation(); setOpen(true); arm(); };
  const mode = qty === 0 ? "plus" : open ? "open" : "badge";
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
          <div className={"qc " + mode} onClick={(e) => e.stopPropagation()}>
            <button className="qc-btn qc-minus" aria-label="-" tabIndex={mode === "open" ? 0 : -1} onClick={dec}>−</button>
            <button className="qc-num" aria-label={String(qty)} onClick={mode === "badge" ? badge : (e) => e.stopPropagation()}>{qty > 0 ? qty : "+"}</button>
            <button className="qc-btn qc-plus" aria-label={t("add")} tabIndex={mode === "open" ? 0 : -1} onClick={inc}>+</button>
            {mode === "plus" ? <button className="qc-hit" aria-label={t("add")} onClick={first} /> : null}
          </div>
        )}
      </div>
    </article>
  );
}
