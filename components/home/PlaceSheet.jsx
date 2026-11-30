"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Scrim from "../menu/Scrim";

// شيت مكان التوصيل: المحافظة (مطلوب) + الحي والمنطقة (اختياري)، وزرار "استخدم موقعي" لو عايز نحددها له.
// الاختيار بيتم جوّه الشيت وبس لما يدوس "تم" بيتطبق على الرئيسية.
const nm = (o, lang) => (o ? ((lang === "en" && o.name_en && !/[\u0600-\u06FF]/.test(o.name_en)) ? o.name_en : o.name_ar) : "");

export default function PlaceSheet({ open, locs, gov, dist, area, lang, onApply, onClose, onLocate, locating, locateMsg, t }) {
  const [g, setG] = useState(gov || "");
  const [d, setD] = useState(dist || "");
  const [a, setA] = useState(area || "");

  useEffect(() => {
    if (!open) return;
    setG(gov || ""); setD(dist || ""); setA(area || "");
  }, [open, gov, dist, area]);

  if (!open) return null;

  const govObj = (locs || []).find((x) => String(x.id) === String(g));
  const distObj = ((govObj && govObj.districts) || []).find((x) => String(x.id) === String(d));
  const areas = (distObj && distObj.areas) || [];

  const node = (
    <Scrim onClose={onClose}>
      <div className="sheet place-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t("place_title")}>
        <div className="grab" />
        <div className="head" style={{ alignItems: "center" }}>
          <h2>{t("place_title")}</h2>
          <button type="button" className="iconbtn" onClick={onClose} aria-label={t("close")}>✕</button>
        </div>
        <div className="body">
          <button type="button" className="locate" onClick={onLocate} disabled={locating}>
            <svg className="pin" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z" /><circle cx="12" cy="10" r="2.6" /></svg>
            <span>{locating ? t("locating") : t("use_my_location")}</span>
          </button>
          {locateMsg ? <div className={"locmsg" + (locateMsg.ok ? " ok" : "")}>{locateMsg.text}</div> : null}

          <div className="field">
            <label>{t("governorate")}</label>
            <select className="input" value={g} onChange={(e) => { setG(e.target.value); setD(""); setA(""); }}>
              <option value="">{t("pick_gov")}</option>
              {(locs || []).map((x) => <option key={x.id} value={x.id}>{nm(x, lang)}</option>)}
            </select>
          </div>

          {govObj && (
            <div className="field">
              <label>{t("district")} <span className="mute">({t("optional")})</span></label>
              <select className="input" value={d} onChange={(e) => { setD(e.target.value); setA(""); }}>
                <option value="">{t("pick_district")}</option>
                {(govObj.districts || []).map((x) => <option key={x.id} value={x.id}>{nm(x, lang)}</option>)}
              </select>
            </div>
          )}

          {distObj && (
            <div className="field">
              <label>{t("area")} <span className="mute">({t("optional")})</span></label>
              <select className="input" value={a} onChange={(e) => setA(e.target.value)}>
                <option value="">{t("pick_area")}</option>
                {areas.map((x) => <option key={x.id} value={x.id}>{nm(x, lang)}</option>)}
              </select>
            </div>
          )}
        </div>
        <div className="foot">
          <button type="button" className="btn dark" style={{ width: "100%" }} disabled={!g} onClick={() => onApply({ gov: g, dist: g ? d : "", area: g ? a : "" })}>{t("done")}</button>
        </div>
      </div>
    </Scrim>
  );
  return typeof document === "undefined" ? node : createPortal(node, document.body);
}
