"use client";
import { money } from "../../lib/i18n";
import Scrim from "./Scrim";

// Cart sheet: the saved lines, quantity steppers, subtotal and the checkout button.
export default function CartSheet({ cart, count, subtotal, t, checkoutDisabled, onClose, onQty, onClear, onCheckout }) {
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
          ) : cart.map((l) => (
            <div key={l.key} className="line">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="nm">{l.name}</div>
                <div className="meta">{[l.variant_name, ...(l.mod_names || [])].filter(Boolean).join(" · ")}</div>
                {l.notes ? <div className="meta">📝 {l.notes}</div> : null}
              </div>
              <div style={{ textAlign: "center" }}>
                <div className="pr">{money(l.unit * l.qty, t)}</div>
                <div className="qty" style={{ marginTop: "var(--sp-2)", gap: "var(--sp-2)" }}>
                  <button onClick={() => onQty(l.key, -1)}>−</button><span className="n">{l.qty}</span><button onClick={() => onQty(l.key, 1)}>+</button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {cart.length > 0 && (
          <div className="foot">
            <div className="between" style={{ marginBottom: "var(--sp-3)" }}><span className="mute">{t("subtotal")}</span><b>{money(subtotal, t)}</b></div>
            <button className="btn" disabled={checkoutDisabled} onClick={onCheckout}>{t("checkout")} · {money(subtotal, t)}</button>
            <button className="btn ghost" style={{ marginTop: "var(--sp-2)", padding: "var(--sp-3)", fontSize: "var(--fs-sm)" }} onClick={onClear}>{t("clear")}</button>
          </div>
        )}
      </div>
    </Scrim>
  );
}
