"use client";
import { ERR } from "../core/i18n/static.js";

export default function Error({ reset }) {
  return (
    <main className="app"><div className="pad" style={{ paddingTop: "var(--sp-6)", textAlign: "center" }}>
      <h2>{ERR.title}</h2>
      <p className="mute">{ERR.titleEn}</p>
      <button className="btn" style={{ marginTop: "var(--sp-4)" }} onClick={() => reset()}>{ERR.retry}</button>
    </div></main>
  );
}
