"use client";
import { useEffect, useState } from "react";
import Sheet from "./ui/Sheet";
import MapPicker from "./MapPicker";
import { DEFAULT_CENTER, gpsPosition } from "../core/lib/point";
import CloseIcon from "./ui/CloseIcon";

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

  return (
    <Sheet
      onClose={onClose}
      className="place-sheet"
      title={t("place_title")}
      headAlign="center"
      dialog
      modal
      label={t("place_title")}
      portal
      right={<button type="button" className="iconbtn" onClick={onClose} aria-label={t("close")}><CloseIcon /></button>}
      foot={<button type="button" className="btn dark" style={{ width: "100%" }} onClick={() => onApply({ lat: p.lat, lng: p.lng, src: "pin" })}>{t("confirm_location")}</button>}
    >
      <button type="button" className="locate" onClick={locate} disabled={locating}>
        <svg className="pin" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z" /><circle cx="12" cy="10" r="2.6" /></svg>
        <span>{locating ? t("locating") : t("use_my_location")}</span>
      </button>
      {note ? <div className={"locmsg" + (note.ok ? " ok" : "")}>{note.text}</div> : null}
      <div className="mapwrap"><MapPicker point={p} onChange={setP} height={300} label={t("your_location")} /></div>
      <div className="mute" style={{ fontSize: "var(--fs-xs)", marginTop: "var(--sp-2)" }}>{t("drag_pin")}</div>
    </Sheet>
  );
}
