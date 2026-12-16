"use client";
import { useState } from "react";
import { img } from "../../core/lib/api";
import { money } from "../../core/lib/i18n";
import Sheet from "../../components/ui/Sheet";
import { addState, eff, groupProgress, hasSale } from "../../core/lib/price";
import { ITEM_PH } from "../../core/lib/placeholder";
import CloseIcon from "../../components/ui/CloseIcon";

// Item detail sheet: size, extras, notes and quantity, opened from a menu item.
export default function ItemSheet({ item, onClose, onAdd, t, readOnly }) {
  const variants = item.variants || [];
  const groups = item.modifier_groups || [];
  const [vid, setVid] = useState(null);
  const [mods, setMods] = useState([]);
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const v = variants.find((x) => x.id === vid);
  // محتاج حجم؟ واخد الحجم؟ — نفس القاعدة اللي بتحدد سعر الزر (lib/price.js)
  const { needSize, ready, missing } = addState(item, vid, mods);
  const optMap = {};
  groups.forEach((g) => g.options.forEach((o) => (optMap[o.id] = o)));
  const base = needSize ? (v ? eff(v.price, v.sale_price) : 0) : eff(item.base_price, item.sale_price);
  const unit = base + mods.reduce((s, id) => s + Number(optMap[id].price || 0), 0);
  const toggleMod = (id) => setMods((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  return (
    <Sheet onClose={onClose} className="psheet" grab={false} head={false} bodyClass={null}>
      <div className="pscroll">
        <div className="phero">
          {item.image_url ? <img src={img(item.image_url, 900)} alt="" /> : <div className="pph" aria-hidden="true">{ITEM_PH}</div>}
          <button className="pclose" aria-label="close" onClick={onClose}><CloseIcon /></button>
        </div>
        <div className="pbody">
          <h2 className="ptitle">{item.name}</h2>
          {item.description ? <p className="pdesc">{item.description}</p> : null}
          {!needSize && <div className="pprice">{hasSale(item.base_price, item.sale_price) ? <span className="price-old">{money(Number(item.base_price), t)}</span> : null}<span className={hasSale(item.base_price, item.sale_price) ? "price-new" : undefined}>{money(eff(item.base_price, item.sale_price), t)}</span></div>}

          {needSize && (
            <div className="pgroup">
              <div className="phead">
                <div><div className="pname">{t("size")}</div><div className="psub">{t("choose_one")}</div></div>
                {!readOnly && <span className={"req" + (v ? " done" : "")}>{v ? "✓" : t("required")}</span>}
              </div>
              {variants.map((x) => (
                <button key={x.id} className={"prow" + (vid === x.id ? " on" : "")} disabled={readOnly} style={readOnly ? { cursor: "default" } : undefined} onClick={() => { if (!readOnly) setVid(x.id); }}>
                  <span className="radio2" />
                  <span className="pn">{x.name}</span>
                  <span className="pp">{hasSale(x.price, x.sale_price) ? <span className="price-old">{money(x.price, t)}</span> : null}<span className={hasSale(x.price, x.sale_price) ? "price-new" : undefined}>{money(eff(x.price, x.sale_price), t)}</span></span>
                </button>
              ))}
            </div>
          )}

          {groups.map((g) => { const gprog = groupProgress(g, mods); return (
            <div key={g.id} className="pgroup">
              <div className="phead">
                <div><div className="pname">{g.name}</div><div className="psub">{gprog.need > 0 ? (gprog.need > 1 ? t("choose_n_min").replace("{n}", gprog.need) : t("choose_one")) : t("extras_optional")}</div></div>
                {!readOnly && gprog.need > 0 && (
                  <span className={"req" + (gprog.done ? " done" : "")}>
                    {gprog.done ? "✓" : t("required") + " · " + t("chosen_of").replace("{a}", gprog.have).replace("{b}", gprog.need)}
                  </span>
                )}
              </div>
              {g.options.map((o) => (
                <button key={o.id} className={"prow" + (mods.includes(o.id) ? " on" : "")} disabled={readOnly} style={readOnly ? { cursor: "default" } : undefined} onClick={() => { if (!readOnly) toggleMod(o.id); }}>
                  <span className="check2">{mods.includes(o.id) ? "✓" : ""}</span>
                  <span className="pn">{o.name}</span>
                  <span className="pp">{Number(o.price) > 0 ? "+" + money(o.price, t) : t("free")}</span>
                </button>
              ))}
            </div>
          ); })}

          {!readOnly && <div className="pgroup">
            {showNotes || notes ? (
              <textarea className="input" rows={2} autoFocus value={notes} maxLength={200} placeholder={t("notes_ph")} onChange={(e) => setNotes(e.target.value)} />
            ) : (
              <button className="notebtn" onClick={() => setShowNotes(true)}>
                <span>💬 {t("special_requests")}</span><u>{t("add_note")}</u>
              </button>
            )}
          </div>}
        </div>
      </div>
      {readOnly ? <div className="pbar"><div className="phint">{t("closed")}</div></div> : <div className="pbar">
        {missing.length > 0 && <div className="phint" data-testid="required-hint">{t("required_group")}: {missing.map((m) => m.group.name + " — " + t("missing_n").replace("{n}", Math.max(0, m.need - m.have))).join(" · ")}</div>}
        {!ready && missing.length === 0 && <div className="phint">{t("complete_choices")}</div>}
        <div className="row" style={{ gap: "var(--sp-3)" }}>
          <div className="qty big"><button onClick={() => setQty(qty + 1)}>+</button><span className="n">{qty}</span><button onClick={() => setQty(Math.max(1, qty - 1))}>−</button></div>
          <button className="btn" style={{ flex: 1 }} disabled={!ready}
            onClick={() => onAdd({ item_id: item.id, name: item.name, variant_id: vid, variant_name: v?.name, mods, mod_names: mods.map((id) => optMap[id].name), unit, qty, notes })}>
            <span>{t("add_to_cart")}</span><span>{ready ? money(unit * qty, t) : (missing.length > 0 ? t("complete_choices") : t("size_required"))}</span>
          </button>
        </div>
      </div>}
    </Sheet>
  );
}
