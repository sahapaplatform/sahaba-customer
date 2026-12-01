"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getOrder, deviceOrders, upsertDeviceOrder, removeDeviceOrder, clearFinishedOrders, isFinished, markOrdersSeen } from "../../lib/api";
import { useLang, money } from "../../lib/i18n";
import { statusChanged, playAlert, unlockAlerts } from "../../lib/alerts";
import { pushSupport, refreshOrderPush } from "../../lib/push";

const STATUS_COLOR = { new: "#2563EB", confirmed: "#7C3AED", preparing: "#B45309", ready: "#16A34A", out_for_delivery: "#0E7490", delivered: "#1B7F4B", cancelled: "#C0392B" };

// طلباتي: every order this device placed, newest first. Statuses refresh live for orders still on
// their way; finished orders stay on the list until the customer clears them. All on-device, no account.
export default function Page() {
  const { t, lang, toggle } = useLang();
  const [rows, setRows] = useState(null); // null = first read pending
  const seen = useRef({}); // آخر حالة معروفة لكل طلب، للتنبيه الصوتي

  const refresh = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return;
    const list = deviceOrders();
    setRows(list);
    // only orders still on their way can change; finished ones keep their last known state
    const live = list.filter((x) => !isFinished(x.st));
    await Promise.all(live.map(async (a) => {
      try {
        const d = await getOrder(a.id, a.token);
        const o = d && d.order;
        if (!o) { removeDeviceOrder(a.id); return; }
        upsertDeviceOrder({ id: a.id, token: a.token, slug: a.slug, st: o.status, n: o.order_number, total: o.total, type: o.order_type, pay: o.payment_status, pm: o.payment_method });
        if (statusChanged(seen.current[a.id], o.status)) playAlert();
        seen.current[a.id] = o.status;
      } catch (e) {
        if (e.status === 404 || e.status === 403) removeDeviceOrder(a.id);
        // a network error keeps the row with its last known status
      }
    }));
    setRows(deviceOrders());
    markOrdersSeen();
  }, []);

  useEffect(() => {
    refresh();
    const iv = setInterval(refresh, 12000);
    const vis = () => { if (!document.hidden) refresh(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); };
  }, [refresh]);

  // الإشعارات متفعّلة على الجهاز؟ نربط كل الطلبات الشغالة بالاشتراك مرة واحدة،
  // مش طلب واحد بس — عشان أي طلب منهم يتغير يوصله إشعاره.
  useEffect(() => {
    if (pushSupport() !== "granted") return;
    deviceOrders().filter((x) => !isFinished(x.st)).forEach((a) => { refreshOrderPush(a.id, a.token).catch(() => {}); });
  }, []);

  useEffect(() => {
    const u = () => unlockAlerts();
    window.addEventListener("pointerdown", u, { once: true });
    window.addEventListener("touchstart", u, { once: true, passive: true });
    window.addEventListener("keydown", u, { once: true });
    return () => { window.removeEventListener("pointerdown", u); window.removeEventListener("touchstart", u); window.removeEventListener("keydown", u); };
  }, []);

  const list = rows || [];
  const live = list.filter((x) => !isFinished(x.st));
  const done = list.filter((x) => isFinished(x.st));
  const when = (ts) => { try { return new Date(ts).toLocaleString(lang === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch { return ""; } };

  const Row = ({ r }) => {
    // طلب أونلاين لسه ماتدفعش مش طلب عادي: بيظهر بشكل مختلف لحد ما يتدفع أو يتلغي
    const unpaid = !!r.pm && r.pm !== "cash" && r.pay === "pending" && r.st === "new";
    return (
    <Link className="oo-row" href={"/order?id=" + r.id + "&token=" + encodeURIComponent(r.token)} data-testid={"oo-" + r.id}>
      <span className="oo-ic" aria-hidden="true">{r.type === "pickup" ? "🏬" : "🛵"}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="oo-nm"><bdi>{r.name || r.slug || t("order")}</bdi>{r.n ? <span className="mute"> #{r.n}</span> : null}</span>
        <span className="oo-sub">{r.ts ? when(r.ts) : ""}{r.total != null ? (r.ts ? " · " : "") + money(r.total, t) : ""}</span>
      </span>
      <span className="oo-st" style={{ "--c": unpaid ? "#B45309" : STATUS_COLOR[r.st] || "#6D7370" }}>{unpaid ? "💳 " + t("pay_incomplete") : r.st ? t("s_" + r.st) : ""}</span>
    </Link>
    );
  };

  return (
    <main className="app">
      <div className="topbar"><div className="in">
        <Link className="iconbtn" href="/" aria-label={t("back")} data-testid="back-home" style={{ flex: "none" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ transform: lang === "ar" ? "scaleX(-1)" : "none" }}><path d="M15 18l-6-6 6-6" /></svg>
        </Link>
        <div className="brand"><div className="ava">{t("brand_letter")}</div><div><div className="nm">{t("my_orders")}</div><div className="sub">{t("orders_on_device")}</div></div></div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle} aria-label={t("lang")}>{t("lang")}</button>
      </div></div>

      {rows === null ? (
        <div className="pad" style={{ paddingTop: "var(--sp-5)" }}>
          <div className="skel" style={{ height: 76, borderRadius: 18 }} />
          <div className="skel" style={{ marginTop: "var(--sp-3)", height: 76, borderRadius: 18 }} />
        </div>
      ) : list.length === 0 ? (
        <div className="pad center" style={{ paddingTop: "var(--sp-6)" }}>
          <div style={{ fontSize: 44 }}>🧾</div>
          <p style={{ fontWeight: 800, marginTop: "var(--sp-2)" }}>{t("orders_empty")}</p>
          <p className="mute" style={{ marginTop: "var(--sp-1)" }}>{t("orders_empty_hint")}</p>
          <Link className="btn" style={{ marginTop: "var(--sp-4)" }} href="/">{t("start_order")}</Link>
        </div>
      ) : (
        <div className="pad" style={{ paddingTop: "var(--sp-4)" }}>
          {live.length > 0 && (
            <>
              <div className="lbl" style={{ marginBottom: "var(--sp-2)" }}>{t("orders_live")}</div>
              <div className="oo-list">{live.map((r) => <Row key={r.id} r={r} />)}</div>
            </>
          )}
          {done.length > 0 && (
            <>
              <div className="lbl" style={{ margin: "var(--sp-4) 0 var(--sp-2)" }}>{t("orders_done")}</div>
              <div className="oo-list">{done.map((r) => <Row key={r.id} r={r} />)}</div>
              <button className="btn ghost" style={{ marginTop: "var(--sp-3)", padding: "var(--sp-3)", fontSize: "var(--fs-sm)" }} data-testid="clear-done"
                onClick={() => { clearFinishedOrders(); setRows(deviceOrders()); }}>{t("clear_done")}</button>
            </>
          )}
        </div>
      )}
    </main>
  );
}
