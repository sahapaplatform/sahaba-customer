"use client";
import { money } from "../../lib/i18n";
import { img } from "../../lib/api";
import Scrim from "./Scrim";

// Cart sheet: the saved lines with thumbnails, quantity steppers, subtotal and the checkout button.
export default function CartSheet({ cart, count, subtotal, min = null, t, imgs = {}, checkoutDisabled, onClose, onQty, onClear, onCheckout }) {
  return (
    <Scrim onClose={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className="head">
          <div><h2>{t("cart")}</h2><div className="mute">{count} {t("items")}</div></div>
          <button className="close" onClick={onClose}>✕</button>
        </div>
        <div className="body">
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
                <div className="cimg">{u ? <img src={img(u, 200)} alt="" loading="lazy" decoding="async" /> : <span>{(l.name || "؟").trim().slice(0, 1)}</span>}</div>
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
        </div>
        {cart.length > 0 && (
          <div className="foot">
            <div className="between" style={{ marginBottom: "var(--sp-3)" }}><span className="mute">{t("subtotal")}</span><b style={{ fontSize: "var(--fs-md)" }}>{money(subtotal, t)}</b></div>
            {min && subtotal < min ? (
              <div className="note" role="status" style={{ marginBottom: "var(--sp-3)" }}>
                ⚠️ {t("min_order")} {money(min, t)} — {t("min_order_short")} {money(min - subtotal, t)}
              </div>
            ) : null}
            <button className="btn" disabled={checkoutDisabled} onClick={onCheckout}>{t("checkout")} · {money(subtotal, t)}</button>
            <button className="cclear" onClick={onClear}>{t("clear")}</button>
          </div>
        )}
      </div>
    </Scrim>
  );
}
