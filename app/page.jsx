"use client";
import { useEffect, useState } from "react";
import { useLang } from "../lib/i18n";

export default function Home() {
  const { t, toggle } = useLang();
  const [s, setS] = useState("");
  useEffect(() => { const d = process.env.NEXT_PUBLIC_DEFAULT_SLUG; if (d) location.replace("/" + d); }, []);
  return (
    <main className="app" style={{ paddingBottom: 24 }}>
      <div className="topbar"><div className="in">
        <div className="brand"><div className="ava">M</div><div><div className="nm">Menue</div><div className="sub">منيو مطعمك أونلاين</div></div></div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle}>{t("lang")}</button>
      </div></div>
      <div className="pad" style={{ paddingTop: 40 }}>
        <div style={{ fontSize: 44 }}>🍽️</div>
        <h1 style={{ fontSize: 28, marginTop: 10 }}>{t("home_title")}</h1>
        <p className="mute" style={{ marginTop: 8, fontSize: 15 }}>{t("home_sub")}</p>
        <div className="field" style={{ marginTop: 24 }}>
          <label>{t("open_orders")}</label>
          <div className="row">
            <input className="input" value={s} onChange={(e) => setS(e.target.value)} dir="ltr" placeholder="demo" onKeyDown={(e) => e.key === "Enter" && s.trim() && (location.href = "/" + s.trim())} />
            <button className="btn sm dark" onClick={() => s.trim() && (location.href = "/" + s.trim())}>{t("go")}</button>
          </div>
        </div>
      </div>
    </main>
  );
}
