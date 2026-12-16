"use client";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import Scrim from "./Scrim";
import CloseIcon from "./CloseIcon";

// شيت واحد لكل الشيتات: الخلفية (Scrim) + المقبض + العنوان + زر الإغلاق + الجسم + الفوتر.
// كل شيت بيبعت محتواه وبس، فالهيكل مش مكرر في كل ملف.
// - left/right: بدل العنوان وزر الإغلاق الافتراضيين لما الشيت محتاج حاجة مختلفة.
// - dialog/modal/label: خصائص الوصول (role/aria) — بتتحط بس لما تتبعت.
// - portal: للشيتات اللي بتتفتح من جوه main.app (الأنيميشن بيكسر الـfixed).
// - after: عقدة تتولد جوه الـScrim جنب الشيت (زي شيت الخريطة بتاع الشيك أوت).
// مكدّس الشيتات المفتوحة: Escape بيقفل الشيت اللي فوق بس، فشيت جوه شيت (زي الخريطة جوه الإتمام)
// مايقفلش الاتنين مع بعض. عيب ١٦ ديسمبر ٢٠٢٦: Escape مكانش بيقفل الإتمام خالص — مفيش أي مستمع للكيبورد.
const openSheets = [];

export default function Sheet({
  onClose,
  locked = false,
  className = "",
  grab = true,
  head = true,
  title,
  left,
  right,
  headAlign,
  closeClass = "close",
  closeAria,
  closeDisabled,
  dialog = false,
  modal = false,
  label,
  portal = false,
  bodyClass = "body",
  foot,
  footStyle,
  after,
  children,
}) {
  useEffect(() => {
    const me = {};
    openSheets.push(me);
    const onKey = (e) => {
      if (e.key !== "Escape" && e.key !== "Esc") return;
      if (openSheets[openSheets.length - 1] !== me) return; // اللي فوق بس
      if (locked) return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      const i = openSheets.indexOf(me);
      if (i >= 0) openSheets.splice(i, 1);
      window.removeEventListener("keydown", onKey);
    };
  }, [locked, onClose]);
  const node = (
    <Scrim onClose={locked ? () => {} : onClose}>
      <div
        className={"sheet" + (className ? " " + className : "")}
        onClick={(e) => e.stopPropagation()}
        role={dialog ? "dialog" : undefined}
        aria-modal={modal ? "true" : undefined}
        aria-label={label}
      >
        {grab ? <div className="grab" /> : null}
        {head ? (
          <div className="head" style={headAlign ? { alignItems: headAlign } : undefined}>
            {left !== undefined ? left : <h2>{title}</h2>}
            {right !== undefined ? right : (
              <button className={closeClass} aria-label={closeAria} onClick={onClose} disabled={closeDisabled}><CloseIcon /></button>
            )}
          </div>
        ) : null}
        {bodyClass ? <div className={bodyClass}>{children}</div> : children}
        {foot ? <div className="foot" style={footStyle}>{foot}</div> : null}
      </div>
      {after}
    </Scrim>
  );
  return portal && typeof document !== "undefined" ? createPortal(node, document.body) : node;
}
