"use client";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getOrder, payOrder, markReceived, store, addActiveOrder, removeActiveOrder, isFinished } from "../../lib/api";
import { useLang, money } from "../../lib/i18n";
import PayScreen from "../../components/PayScreen";

const FLOW = ["new", "confirmed", "preparing", "ready", "out_for_delivery", "delivered"];
const ICON = { new: "🧾", confirmed: "✅", preparing: "👨‍🍳", ready: "🔔", out_for_delivery: "🛵", delivered: "🎉", cancelled: "✕" };

function View() {
  const sp = useSearchParams();
  const id = sp.get("id"), token = sp.get("token"), fromPay = sp.get("from") === "pay";
  const { t, toggle } = useLang();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [walletWait, setWalletWait] = useState(false);
  const [slug, setSlug] = useState("");
  const [at, setAt] = useState("");
  const [gaveUp, setGaveUp] = useState(false); // stop "confirming" after a while if the payment never confirms
  const timer = useRef(null);

  const load = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return; // no polling from background tabs
    try {
      const d = await getOrder(id, token);
      setData(d);
      if (d && d.order) { if (isFinished(d.order.status)) removeActiveOrder(id); else addActiveOrder({ id, token, slug: (() => { try { const l = JSON.parse(store.get("menue:last", "null")); return l && l.id === id ? l.slug : undefined; } catch {} })() }); }
      setErr("");
      setAt(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
    } catch (e) { if (e.status === 404 || e.status === 403) removeActiveOrder(id); setErr(t(e.code) !== e.code ? t(e.code) : t("err")); }
  }, [id, token]);

  useEffect(() => {
    try { const l = JSON.parse(store.get("menue:last", "null")); if (l && l.slug) setSlug(l.slug); } catch {}
  }, []);
  useEffect(() => {
    if (!id || !token) return;
    load();
    timer.current = setInterval(load, fromPay && !gaveUp ? 2500 : 5000);
    return () => clearInterval(timer.current);
  }, [id, token, load, fromPay, gaveUp]);
  useEffect(() => { if (!fromPay) return; const x = setTimeout(() => setGaveUp(true), 30000); return () => clearTimeout(x); }, [fromPay]);

  const o = data && data.order;
  useEffect(() => { if (o && (o.status === "delivered" || o.status === "cancelled")) clearInterval(timer.current); }, [o]);

  const confirmReceived = async () => {
    if (busy) return;
    setBusy(true);
    try { await markReceived(id, token); removeActiveOrder(id); await load(); }
    catch (e) { setErr(t(e.code) !== e.code ? t(e.code) : t("err")); }
    setBusy(false);
  };

  const retry = async () => {
    if (busy) return;
    setBusy(true);
    try { const r = await payOrder(id, token, location.origin + "/return"); if (r.payment && r.payment.checkout_url) location.href = r.payment.checkout_url; else if (r.payment && r.payment.wallet_pending) { setErr(""); setWalletWait(true); } else setErr(t("err")); }
    catch (e) { setWalletWait(false); setErr(t(e.code) !== e.code ? t(e.code) : t("err")); }
    setBusy(false);
  };

  if (!id || !token) return <main className="app"><div className="pad" style={{ paddingTop: "var(--sp-5)" }}><Link className="btn ghost" href="/">{t("back")}</Link></div></main>;
  if (!o && fromPay && !err) return <PayScreen title={t("pay_chk_t")} sub={t("pay_chk_s")} secure={t("pay_secure")} brand={t("brand")} />;
  if (!o) return (
    <main className="app"><div className="pad" style={{ paddingTop: "var(--sp-5)" }}>
      {err ? <div className="err">{err}</div> : <><div className="skel" style={{ height: 110, borderRadius: 22 }} /><div className="skel" style={{ marginTop: "var(--sp-4)", height: 120, borderRadius: 18 }} /></>}
    </div></main>
  );

  const idx = FLOW.indexOf(o.status);
  const flow = o.order_type === "pickup" ? ["new", "confirmed", "preparing", "ready", "delivered"] : FLOW;
  const steps = o.status === "cancelled" ? [] : flow.filter((s) => !(o.order_type === "pickup" && s === "out_for_delivery"));
  const cash = o.payment_method === "cash";
  const paid = o.payment_status === "paid";
  const failedPay = o.payment_status === "failed";
  const confirming = fromPay && !cash && !paid && !failedPay && o.status !== "cancelled" && !gaveUp;

  return (
    <main className="app">
      <div className="topbar"><div className="in">
        <div className="brand"><div className="ava">{t("brand_letter")}</div><div><div className="nm">{t("order_no")} #{o.order_number}</div><div className="sub">{t("live")} · {t("updated")} {at}</div></div></div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle}>{t("lang")}</button>
      </div></div>

      <section className="status-hero">
        <div className="num">{o.order_type === "pickup" ? "🏬 " + t("pickup") : "🛵 " + t("delivery_t")}</div>
        <h1>{t("s_" + o.status)}</h1>
        <p style={{ opacity: 0.82, marginTop: "var(--sp-1)", fontSize: "var(--fs-sm)" }}>{t("d_" + o.status)}</p>
        <div style={{ marginTop: "var(--sp-3)", display: "flex", gap: "var(--sp-2)", flexWrap: "wrap" }}>
          {o.status === "cancelled" ? <span className="pill bad">{t("s_cancelled")}</span> : <span className="pill live">● {t("live")}</span>}
          {cash && !paid ? <span className="pill warn">💵 {o.order_type === "delivery" ? t("cash_due_d") : t("cash_due")}</span> : paid ? <span className="pill ok">✓ {t("paid")}</span> : null}
        </div>
      </section>

      {cash && !paid && o.status !== "cancelled" && (
        <div className="pad">
          <div className="cashbox">
            <div className="mute" style={{ fontWeight: 800, color: "#9A4708" }}>{t("cash_box_title")}</div>
            <div className="amt">{money(o.total, t)}</div>
            <div className="mute" style={{ color: "#8A5A1E", marginTop: 2 }}>{t("cash_box_note")}</div>
          </div>
        </div>
      )}

      {fromPay && !cash && o.status !== "cancelled" && (
        <div className="pad">
          {paid ? <div className="paystate ok"><div className="ic">✓</div><div><h2>{t("pay_ok_t")}</h2><p>{t("pay_ok_s")}</p></div></div>
            : confirming ? <div className="paystate chk"><div className="ic">⟳</div><div><h2>{t("pay_chk_t")}</h2><p>{t("pay_chk_s")}</p></div></div>
            : failedPay ? <div className="paystate bad"><div className="ic">!</div><div><h2>{t("pay_bad_t")}</h2><p>{t("pay_bad_s")}</p></div></div>
            : <div className="paystate wait"><div className="ic">…</div><div><h2>{t("pay_wait_t")}</h2><p>{t("pay_wait_s")}</p></div></div>}
        </div>
      )}

      {!cash && !paid && !confirming && o.status !== "cancelled" && (
        <div className="pad">
          <div className="card">
            <div className="between"><span style={{ fontWeight: 800 }}>{t("payment_state")}</span><span className="pill warn">{o.payment_status === "failed" ? t("failed") : t("pending")}</span></div>
            <button className="btn" style={{ marginTop: "var(--sp-3)" }} disabled={busy} onClick={retry}>{o.payment_status === "failed" ? t("retry_pay") : t("pay_now")} · {money(o.total, t)}</button>
            {walletWait && <div className="mute" style={{ marginTop: "var(--sp-3)" }}>{t("wallet_wait")}</div>}
          </div>
        </div>
      )}

      {(o.order_type === "pickup" ? o.status === "ready" : o.status === "out_for_delivery") && (
        <div className="pad">
          <div className="card">
            <div className="mute" style={{ marginBottom: "var(--sp-3)" }}>{t("received_ask")}</div>
            <button className="btn btn-pulse" data-testid="received" disabled={busy} onClick={confirmReceived}>🎉 {t("received_btn")}</button>
          </div>
        </div>
      )}

      {steps.length > 0 && (
        <div className="pad">
          <div className="card">
            <ul className="tl">
              {steps.map((s, i) => {
                const done = i < idx;
                const now = i === idx;
                return (
                  <li key={s} className={(done ? "on" : "") + (now ? " now" : "")}>
                    <span className="dot">{done ? "✓" : ICON[s]}</span>
                    <span><span className="tt" data-testid={now ? "status" : undefined}>{t("s_" + s)}</span><span className="ts" style={{ display: "block" }}>{now ? t("d_" + s) : ""}</span></span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      <div className="pad">
        <div className="card">
          <h3 style={{ fontSize: "var(--fs-md)", marginBottom: "var(--sp-2)" }}>{t("items")}</h3>
          {(data.items || []).map((it, i) => (
            <div key={i} className="line">
              <span className="qty" style={{ padding: "2px 8px", fontSize: "var(--fs-sm)", fontWeight: 800 }}>{it.quantity}×</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="nm">{it.name}</div>
                {it.variant ? <div className="meta">{it.variant}</div> : null}
                {(it.modifiers || []).length > 0 ? <div className="meta">+ {(it.modifiers || []).map((m) => m.name).join(" · ")}</div> : null}
                {it.notes ? <div className="meta">📝 {it.notes}</div> : null}
              </div>
              <span className="pr">{money(it.total_price ?? 0, t)}</span>
            </div>
          ))}
          <div className="sum" style={{ marginTop: "var(--sp-3)", border: 0, padding: 0 }}>
            {o.subtotal != null && <div className="r"><span>{t("subtotal")}</span><span>{money(o.subtotal, t)}</span></div>}
            {o.service_fee != null && <div className="r"><span>{t("service_fee")}</span><span>{money(o.service_fee, t)}</span></div>}
            {Number(o.delivery_fee) > 0 && <div className="r"><span>{t("delivery")}</span><span>{money(o.delivery_fee, t)}</span></div>}
            {Number(o.coupon_discount) > 0 && <div className="r"><span>{t("discount")}</span><span>−{money(o.coupon_discount, t)}</span></div>}
            <div className="r total"><span>{t("total")}</span><span data-testid="total">{money(o.total, t)}</span></div>
          </div>
          <div className="between" style={{ marginTop: "var(--sp-2)" }}>
            <span className="mute">{t("payment_state")}</span>
            <span className={paid ? "pill ok" : "pill warn"} data-testid="pay">{paid ? t("paid") : cash ? (o.order_type === "delivery" ? t("cash_due_d") : t("cash_due")) : t("pending")}</span>
          </div>
        </div>
        <Link className="btn ghost" style={{ marginTop: "var(--sp-3)" }} href={slug ? "/" + slug : "/"}>{t("back")}</Link>
      </div>
      {err && <div className="pad"><div className="err">{err}</div></div>}
    </main>
  );
}
export default function Page() { return <Suspense fallback={null}><View /></Suspense>; }
