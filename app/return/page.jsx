"use client";
import { useEffect, useState } from "react";
import { useLang } from "../../lib/i18n";
export default function Return() {
  const { t } = useLang();
  const [none, setNone] = useState(false);
  useEffect(() => {
    try {
      const l = JSON.parse(localStorage.getItem("menue:last") || "null");
      if (l && l.id) return location.replace("/order?id=" + l.id + "&token=" + encodeURIComponent(l.token));
    } catch {}
    setNone(true);
  }, []);
  return <main className="app"><div className="pad" style={{ paddingTop: 24 }}>{none ? <a href="/">{t("back")}</a> : <p className="mute">{t("loading")}</p>}</div></main>;
}
