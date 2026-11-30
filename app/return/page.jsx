"use client";
import { useEffect, useState } from "react";
import { useLang } from "../../lib/i18n";
import { store } from "../../lib/api";
import PayScreen from "../../components/PayScreen";
export default function Return() {
  const { t } = useLang();
  const [none, setNone] = useState(false);
  useEffect(() => {
    try {
      const l = JSON.parse(store.get("menue:last", "null"));
      if (l && l.id) return location.replace("/order?id=" + l.id + "&token=" + encodeURIComponent(l.token) + "&from=pay");
    } catch {}
    setNone(true);
  }, []);
  if (!none) return <PayScreen title={t("pay_chk_t")} sub={t("pay_chk_s")} secure={t("pay_secure")} brand={t("brand")} />;
  return <main className="app"><div className="pad" style={{ paddingTop: "var(--sp-5)" }}><a className="btn ghost" href="/">{t("back")}</a></div></main>;
}
