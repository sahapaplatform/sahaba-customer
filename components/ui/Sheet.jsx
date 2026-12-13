"use client";
import { createPortal } from "react-dom";
import Scrim from "./Scrim";
import CloseIcon from "./CloseIcon";

// شيت واحد لكل الشيتات: الخلفية (Scrim) + المقبض + العنوان + زر الإغلاق + الجسم + الفوتر.
// كل شيت بيبعت محتواه وبس، فالهيكل مش مكرر في كل ملف.
// - left/right: بدل العنوان وزر الإغلاق الافتراضيين لما الشيت محتاج حاجة مختلفة.
// - dialog/modal/label: خصائص الوصول (role/aria) — بتتحط بس لما تتبعت.
// - portal: للشيتات اللي بتتفتح من جوه main.app (الأنيميشن بيكسر الـfixed).
// - after: عقدة تتولد جوه الـScrim جنب الشيت (زي شيت الخريطة بتاع الشيك أوت).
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
