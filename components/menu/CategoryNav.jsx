"use client";

// Sticky category chips: tapping one smooth-scrolls to its section.
export default function CategoryNav({ cats, active, onJump }) {
  return (
    <nav className="cats"><div className="scroll">
      {cats.map((c) => (
        <button key={c.id} className={"chip" + (active === c.id ? " on" : "")} onClick={() => onJump(c.id)}>{c.name}</button>
      ))}
    </div></nav>
  );
}
