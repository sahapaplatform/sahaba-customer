"use client";
import { useEffect, useState } from "react";
import { money } from "../../core/lib/i18n";
import { img } from "../../core/lib/api";
import { ITEM_PH } from "../../core/lib/placeholder";
import Sheet from "../../components/ui/Sheet";

// Cart sheet: the saved lines with thumbnails, quantity steppers, subtotal and the checkout button.
export default function CartSheet({ cart, count, subtotal, payable = null, discount = 0, min = null, t, imgs = {}, checkoutDisabled, priceChanged = false, cleaned = 0, onClose, onQty, onClear, onCheckout }) {
  // Clearing the whole cart takes two taps: the first one only arms the button, so a stray tap cannot empty it.
  const [confirmClear, setConfirmClear] = useState(false);
  useEffect(() => {
    if (!confirmClear) return undefined;
    const id = setTimeout(() => setConfirmClear(false), 4000);
    return () => clearTimeout(id);
  }, [confirmClear]);
  const tapClear = () => {
    if (confirmClear) { setConfirmClear(false); onClear(); } else setConfirmClear(true);
  };
  return (
    <Sheet
      onClose={onClose}
      left={<div><h2>{t("cart")}</h2><div className="mute">{count} {t("items")}</div></div>}
      foot={cart.length > 0 ? (
        <>
          <div className="between" style={{ marginBottom: "var(--sp-3)" }}><span className="mute">{t("subtotal")}</span><b style={{ fontSize: "var(--fs-md)" }}>{subtotal == null ? t("calculating") : money(subtotal, t)}</b></div>
          {discount > 0 && <div className="between" style={{ marginBottom: "var(--sp-2)", color: "var(--ok-strong)", fontWeight: 800 }}><span>{t("offer_discount")}</span><span>{"− " + money(discount, t)}</span></div>}
          {priceChanged ? <div className="note" role="status" style={{ marginBottom: "var(--sp-3)" }}>{t("prices_updated")}</div> : null}
          {cleaned > 0 ? <div className="note" role="status" data-testid="cart-cleaned" style={{ marginBottom: "var(--sp-3)" }}>{t("cart_cleaned")}</div> : null}
          {min && subtotal != null && subtotal < min ? (
            <div className="note" role="status" style={{ marginBottom: "var(--sp-3)" }}>
              ⚠️ {t("min_order")} {money(min, t)} — {t("min_order_short")} {money(min - subtotal, t)}
            </div>
          ) : null}
          <button className="btn" disabled={checkoutDisabled || subtotal == null} onClick={onCheckout}>{t("checkout")} · {payable == null ? t("calculating") : money(payable, t)} {t("before_delivery")}</button>
          <button className="cclear" onClick={tapClear} data-armed={confirmClear ? "1" : "0"}>{confirmClear ? t("clear_confirm") : t("clear")}</button>
        </>
      ) : null}
    >
      {cart.length === 0 ? (
        <div className="center" style={{ padding: "24px 0" }}>
          <div style={{ fontSize: 40 }}>🛒</div>
          <p style={{ fontWeight: 800, marginTop: "var(--sp-2)" }}>{t("empty")}</p>
          <p className="mute">{t("empty_hint")}</p>
          <button className="btn ghost" style={{ marginTop: "var(--sp-4)" }} onClick={onClose}>{t("browse")}</button>
        </div>
      ) : cart.map((l) => {
        const u = imgs[l.item_id];
        const meta = [l.variant_name, ...(l.mod_names || [])].filter(Boolean).join(" · ");
        return (
          <div key={l.key} className="cline">
            <div className="cimg">{u ? <img src={img(u, 200)} alt="" loading="lazy" decoding="async" /> : <span aria-hidden="true">{ITEM_PH}</span>}</div>
            <div className="cinfo">
              <div className="cnm">{l.name}</div>
              {meta ? <div className="cmeta">{meta}</div> : null}
              {l.notes ? <div className="cnotes">📝 {l.notes}</div> : null}
              <div className="cunit">{money(l.unit, t)}</div>
            </div>
            <div className="cside">
              <div className="ctot">{money(l.unit * l.qty, t)}</div>
              <div className="cqty">
                <button className="plus" aria-label={t("qty_inc")} onClick={() => onQty(l.key, 1)}>+</button>
                <span className="n">{l.qty}</span>
                <button aria-label={l.qty === 1 ? t("remove") : t("qty_dec")} onClick={() => onQty(l.key, -1)}>{l.qty === 1 ? "🗑" : "−"}</button>
              </div>
            </div>
          </div>
        );
      })}
    </Sheet>
  );
}
