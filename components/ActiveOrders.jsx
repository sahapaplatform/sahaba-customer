"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { getOrder, activeOrders, removeActiveOrder, upsertDeviceOrder, isFinished } from "../lib/api";
import { useLang } from "../lib/i18n";

const STATUS_COLOR = { new: "#2563EB", confirmed: "#7C3AED", preparing: "#B45309", ready: "#16A34A", out_for_delivery: "#0E7490" };

// Shows the customer's undelivered orders on every page until they are delivered or cancelled.
export default function ActiveOrders() {
  const path = usePathname();
  const { t } = useLang();
  const [rows, setRows] = useState([]);
  const [alertIds, setAlertIds] = useState([]);
  const barRef = useRef(null);
  const titleRef = useRef({ orig: null, timer: null, stop: null });

  const readUn = () => { try { return JSON.parse(localStorage.getItem("menue:unack") || "{}"); } catch (e) { return {}; } };
  const writeUn = (u) => { try { localStorage.setItem("menue:unack", JSON.stringify(u)); } catch (e) {} };

  // Attention stays on (pulse + shake in the status colour) until the customer taps the bar.
  const notify = useCallback((ids, vibrate) => {
    const u = readUn();
    ids.forEach((id) => { u[id] = 1; });
    writeUn(u);
    setAlertIds(Object.keys(u));
    if (vibrate) { try { if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 500]); } catch (e) {} }
  }, []);

  const ack = useCallback((id) => {
    const u = readUn();
    delete u[id];
    writeUn(u);
    setAlertIds(Object.keys(u));
  }, []);

  // Blinking tab title while any status change is unacknowledged.
  useEffect(() => {
    const T = titleRef.current;
    if (!alertIds.length) {
      if (T.timer) { clearInterval(T.timer); T.timer = null; }
      if (T.orig !== null) { document.title = T.orig; T.orig = null; }
      return;
    }
    if (T.timer) return;
    if (T.orig === null) T.orig = document.title;
    let on = false;
    T.timer = setInterval(() => { on = !on; document.title = on ? "🔔 " + t("my_order") : T.orig; }, 1000);
  }, [alertIds, t]);

  const refresh = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return;
    const list = activeOrders();
    const out = [];
    await Promise.all(list.map(async (a) => {
      try {
        const d = await getOrder(a.id, a.token);
        const o = d && d.order;
        if (!o) { removeActiveOrder(a.id); return; }
        // the history list follows the live status, so "طلباتي" shows the same state as this bar
        upsertDeviceOrder({ id: a.id, token: a.token, slug: a.slug, st: o.status, n: o.order_number, total: o.total, type: o.order_type });
        if (isFinished(o.status)) { removeActiveOrder(a.id); return; }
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
    const un = readUn();
    Object.keys(un).forEach((id) => { if (!final.find((r) => r.id === id)) delete un[id]; });
    writeUn(un);
    if (changed.length) notify(changed.map((r) => r.id), true);
    else setAlertIds(Object.keys(un));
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

  useEffect(() => { if (path === "/order") { writeUn({}); setAlertIds([]); } }, [path]);

  if (path === "/order" || !rows.length) return null;
  return (
    <div ref={barRef} data-testid="active-orders" className="ao-wrap">
      {rows.map((r) => (
        <Link key={r.id} style={{ "--c": STATUS_COLOR[r.st] || "#0F6944" }} data-status={r.st} className={"ao-bar" + (alertIds.includes(r.id) ? " ao-alert" : "")} data-alert={alertIds.includes(r.id) ? "1" : "0"} href={"/order?id=" + r.id + "&token=" + encodeURIComponent(r.token)}
           onClick={() => ack(r.id)}>
          <span style={{ fontSize: "var(--fs-lg)" }}>🧾</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontWeight: 800, fontSize: "var(--fs-sm)" }}>{t("my_order")}{r.n ? " #" + r.n : ""}</span>
            <span style={{ display: "block", fontSize: "var(--fs-xs)", opacity: 0.8 }}>{r.st ? t("s_" + r.st) : ""}</span>
          </span>
          <span style={{ background: "#fff", color: "var(--c)", borderRadius: 999, padding: "6px 12px", fontWeight: 800, fontSize: "var(--fs-sm)" }}>{t("track")}</span>
        </Link>
      ))}
    </div>
  );
}
