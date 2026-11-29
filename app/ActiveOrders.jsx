"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getOrder, activeOrders, removeActiveOrder, isFinished } from "../lib/api";
import { useLang } from "../lib/i18n";

// Shows the customer's undelivered orders on every page until they are delivered or cancelled.
export default function ActiveOrders() {
  const path = usePathname();
  const { t } = useLang();
  const [rows, setRows] = useState([]);
  const [alertIds, setAlertIds] = useState([]);
  const barRef = useRef(null);
  const titleRef = useRef({ orig: null, timer: null, stop: null });

  // Strong attention cue for ~10s after a status change: flash, vibrate, blinking tab title.
  const notify = useCallback((ids, label) => {
    setAlertIds(ids);
    try { if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 500]); } catch (e) {}
    const T = titleRef.current;
    if (T.orig === null) T.orig = document.title;
    if (T.timer) clearInterval(T.timer);
    let on = false;
    T.timer = setInterval(() => { on = !on; document.title = on ? "🔔 " + label : T.orig; }, 1000);
    const end = () => { if (T.timer) clearInterval(T.timer); T.timer = null; document.title = T.orig; T.orig = null; setAlertIds([]); };
    if (T.stop) clearTimeout(T.stop);
    T.stop = setTimeout(end, 12000);
  }, []);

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
    const final = list.map((a) => out.find((x) => x.id === a.id)).filter(Boolean);
    let seen = {};
    try { seen = JSON.parse(localStorage.getItem("menue:seen") || "{}"); } catch (e) {}
    const changed = final.filter((r) => r.st && seen[r.id] && seen[r.id] !== r.st);
    final.forEach((r) => { if (r.st) seen[r.id] = r.st; });
    try { localStorage.setItem("menue:seen", JSON.stringify(seen)); } catch (e) {}
    setRows(final);
    if (changed.length) notify(changed.map((r) => r.id), t("s_" + changed[0].st));
  }, [notify, t]);

  // Keep page headers below the fixed order bar.
  useEffect(() => {
    const set = () => document.documentElement.style.setProperty("--ao-h", (barRef.current ? barRef.current.offsetHeight : 0) + "px");
    set();
    window.addEventListener("resize", set);
    return () => { window.removeEventListener("resize", set); document.documentElement.style.setProperty("--ao-h", "0px"); };
  }, [rows, path]);

  useEffect(() => {
    refresh();
    const iv = setInterval(refresh, 12000);
    const vis = () => { if (!document.hidden) refresh(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); };
  }, [refresh, path]);

  if (path === "/order" || !rows.length) return null;
  return (
    <div ref={barRef} data-testid="active-orders" className="ao-wrap">
      {rows.map((r) => (
        <a key={r.id} className={"ao-bar" + (alertIds.includes(r.id) ? " ao-alert" : "")} data-alert={alertIds.includes(r.id) ? "1" : "0"} href={"/order?id=" + r.id + "&token=" + encodeURIComponent(r.token)}
           onClick={() => setAlertIds([])}>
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
