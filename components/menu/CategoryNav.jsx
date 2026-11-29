"use client";
import { useEffect, useRef } from "react";

// Sticky category chips: tapping one smooth-scrolls to its section; the active chip
// (set by scroll position) is kept visible by scrolling the chip bar (works in RTL).
export default function CategoryNav({ cats, active, onJump }) {
  const box = useRef(null);
  useEffect(() => {
    const sc = box.current;
    if (!sc || !active) return;
    const chip = sc.querySelector(".chip.on");
    if (!chip) return;
    const a = chip.getBoundingClientRect(), b = sc.getBoundingClientRect();
    const delta = (a.left + a.width / 2) - (b.left + b.width / 2);
    if (Math.abs(delta) > 2) sc.scrollBy({ left: delta, behavior: "smooth" });
  }, [active]);
  return (
    <nav className="cats"><div className="scroll" ref={box}>
      {cats.map((c) => (
        <button key={c.id} className={"chip" + (active === c.id ? " on" : "")} onClick={() => onJump(c.id)}>{c.name}</button>
      ))}
    </div></nav>
  );
}
