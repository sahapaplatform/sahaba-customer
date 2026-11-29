"use client";
import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getOrder, activeOrders, removeActiveOrder, isFinished } from "../lib/api";
import { useLang } from "../lib/i18n";

// Shows the customer's undelivered orders on every page until they are delivered or cancelled.
export default function ActiveOrders() {
  const path = usePathname();
  const { t } = useLang();
  const [rows, setRows] = useState([]);

  const refresh = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return;
    const list = activeOrders();
    const out = [];
    await Promise.all(list.map(async (a) => {
      try {
        const d = await getOrder(a.id, a.token);
        const o = d && d.order;
        if (!o || isFinished(o.status)) { removeActiveOrder(a.id); return; }
        out.push({ ...a, n: o.order_number, st: o.status });
      } catch (e) {
        if (e.status === 404 || e.status === 403) removeActiveOrder(a.id);
        else out.push({ ...a, n: a.n, st: a.st }); // network error: keep it
      }
    }));
    setRows(list.map((a) => out.find((x) => x.id === a.id)).filter(Boolean));
  }, []);

  useEffect(() => {
    refresh();
    const iv = setInterval(refresh, 20000);
    const vis = () => { if (!document.hidden) refresh(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); };
  }, [refresh, path]);

  if (path === "/order" || !rows.length) return null;
  return (
    <div data-testid="active-orders" style={{ maxWidth: 720, margin: "0 auto", padding: "8px 12px 0" }}>
      {rows.map((r) => (
        <a key={r.id} href={"/order?id=" + r.id + "&token=" + encodeURIComponent(r.token)}
           style={{ display: "flex", alignItems: "center", gap: 10, background: "#171310", color: "#fff", borderRadius: 16, padding: "10px 14px", marginBottom: 6, textDecoration: "none" }}>
          <span style={{ fontSize: 20 }}>🧾</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontWeight: 800, fontSize: 14 }}>{t("my_order")}{r.n ? " #" + r.n : ""}</span>
            <span style={{ display: "block", fontSize: 12.5, opacity: 0.8 }}>{r.st ? t("s_" + r.st) : ""}</span>
          </span>
          <span style={{ background: "#E4570F", borderRadius: 999, padding: "6px 12px", fontWeight: 800, fontSize: 13 }}>{t("track")}</span>
        </a>
      ))}
    </div>
  );
}
