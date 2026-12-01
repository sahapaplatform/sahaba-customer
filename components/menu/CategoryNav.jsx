"use client";
import { useEffect, useRef, useState } from "react";
import Scrim from "./Scrim";

// Sticky text tabs: the active tab (set by scroll position) has an underline and is kept in view by
// scrolling the tab bar (works in RTL). The list button at the end opens a sheet with every section
// and its item count; tapping a row jumps to that section.
export default function CategoryNav({ cats, active, onJump, t }) {
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const sc = box.current;
    if (!sc || !active) return;
    const tab = sc.querySelector(".ctab.on");
    if (!tab) return;
    const a = tab.getBoundingClientRect(), b = sc.getBoundingClientRect();
    const delta = (a.left + a.width / 2) - (b.left + b.width / 2);
    if (Math.abs(delta) > 2) sc.scrollBy({ left: delta, behavior: "smooth" });
  }, [active]);
  const title = t ? t("menu_sections") : "";
  return (
    <>
      <nav className="cats cats-tabs">
        <button className="cats-more" aria-label={title} onClick={() => setOpen(true)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>
        </button>
        <div className="scroll" ref={box}>
          {cats.map((c) => (
            <button key={c.id} className={"ctab" + (active === c.id ? " on" : "")} onClick={() => onJump(c.id)}>{c.name}</button>
          ))}
        </div>
      </nav>
      {open ? (
        <Scrim onClose={() => setOpen(false)}>
          <div className="sheet secsheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
            <div className="grab" />
            <div className="head"><h2>{title}</h2><button className="x" aria-label="close" onClick={() => setOpen(false)}>✕</button></div>
            <ul className="seclist">
              {cats.map((c) => (
                <li key={c.id}>
                  <button className={active === c.id ? "on" : ""} onClick={() => { setOpen(false); onJump(c.id); }}>
                    <span className="sl-name">{c.name}</span>
                    <span className="sl-n">{c.items.length}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Scrim>
      ) : null}
    </>
  );
}
