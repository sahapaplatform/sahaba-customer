"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Scrim from "../menu/Scrim";
import MapPicker from "../map/MapPicker";
import { DEFAULT_CENTER, gpsPosition } from "../../lib/point";

// شيت "موقعك": خريطة فيها دبوس العميل. بيفتح على موقعه من الـ GPS، والعميل يسحب الدبوس لو المكان غلط،
// وبعدين يدوس "تأكيد". مفيش اختيار من قوايم. مستخدم في الرئيسية وفي الشيك أوت.
export default function PointSheet({ open, point, msg, onApply, onClose, t }) {
  const [p, setP] = useState(point || DEFAULT_CENTER);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState(null);

  useEffect(() => {
    if (!open) return;
    setP(point || DEFAULT_CENTER);
    setNote(msg || null);
  }, [open, point, msg]);

  if (!open) return null;

  const locate = async () => {
    setLocating(true); setNote(null);
    const g = await gpsPosition();
    setLocating(false);
    if (g) setP(g); else setNote({ ok: false, text: t("location_failed") });
  };

  const node = (
    <Scrim onClose={onClose}>
      <div className="sheet place-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t("place_title")}>
        <div className="grab" />
        <div className="head" style={{ alignItems: "center" }}>
          <h2>{t("place_title")}</h2>
          <button type="button" className="iconbtn" onClick={onClose} aria-label={t("close")}>✕</button>
        </div>
        <div className="body">
          <button type="button" className="locate" onClick={locate} disabled={locating}>
            <svg className="pin" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z" /><circle cx="12" cy="10" r="2.6" /></svg>
            <span>{locating ? t("locating") : t("use_my_location")}</span>
          </button>
          {note ? <div className={"locmsg" + (note.ok ? " ok" : "")}>{note.text}</div> : null}
          <div className="mapwrap"><MapPicker point={p} onChange={setP} height={300} label={t("your_location")} /></div>
          <div className="mute" style={{ fontSize: "var(--fs-xs)", marginTop: "var(--sp-2)" }}>{t("drag_pin")}</div>
        </div>
        <div className="foot">
          <button type="button" className="btn dark" style={{ width: "100%" }} onClick={() => onApply({ lat: p.lat, lng: p.lng, src: "pin" })}>{t("confirm_location")}</button>
        </div>
      </div>
    </Scrim>
  );
  return typeof document === "undefined" ? node : createPortal(node, document.body);
}
