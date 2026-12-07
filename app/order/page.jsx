"use client";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getOrder, getMenu, img, payOrder, cancelOrder, switchMethod, markReceived, store, addActiveOrder, removeActiveOrder, upsertDeviceOrder, deviceOrders, orderToken, isFinished, markOrdersSeen } from "../../lib/api";
import { useLang, money } from "../../lib/i18n";
import PayScreen from "../../components/PayScreen";
import OrderPushCard from "../../components/push/OrderPushCard";
import { statusChanged, playAlert, unlockAlerts } from "../../lib/alerts";

const FLOW = ["new", "confirmed", "preparing", "ready", "out_for_delivery", "delivered"];
const ICON = { new: "🧾", confirmed: "✅", preparing: "👨‍🍳", ready: "🔔", out_for_delivery: "🛵", delivered: "🎉", cancelled: "✕" };

function View() {
  const sp = useSearchParams();
  const id = sp.get("id"), urlToken = sp.get("token"), fromPay = sp.get("from") === "pay";
  // توكن الطلب مابيتحطش في الـURL: بنجيبه من سجل طلبات الجهاز، ولو اللينك قديم وفيه توكن بنقراه مرة
  // وبعدين بنشيله من شريط العنوان والهيستوري على طول.
  const [token] = useState(() => urlToken || orderToken(id));
  useEffect(() => {
    if (!urlToken || typeof window === "undefined") return;
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("token");
      window.history.replaceState(window.history.state, "", u.pathname + (u.search || "") + u.hash);
    } catch {}
  }, [urlToken]);
  const [autoPay] = useState(() => sp.get("pay") === "1"); // checkout sends the customer here to start the payment
  const [autoPaying, setAutoPaying] = useState(autoPay); // keep the branded hand-off screen up until the payment page opens
  const payStarted = useRef(false);
  const { t, toggle, lang } = useLang();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [walletWait, setWalletWait] = useState(false);
  const [waitSec, setWaitSec] = useState(0);
  const [sel, setSel] = useState("");        // payment method picked on this screen
  const [askCancel, setAskCancel] = useState(false);
  const [slug, setSlug] = useState("");
  const [at, setAt] = useState("");
  const [gaveUp, setGaveUp] = useState(false);
  // الهيدر بيجيب لوجو المطعم اللي الطلب منه؛ لو مفيش أو وقع تحميله يحط شعار سحابة،
  // والحرف آخر حل لو حتى شعار سحابة ما اتحملش
  const [avaSrc, setAvaSrc] = useState("/logo-tile.png");
  const [ownSlug, setOwnSlug] = useState(null); // مطعم الطلب ده المؤكد من سجل الجهاز بس // stop "confirming" after a while if the payment never confirms
  const timer = useRef(null);
  const prevStatus = useRef(null); // آخر حالة شوفناها، عشان نعرف إمتى نضرب تنبيه صوتي
  const backHref = useRef("/"); // where back goes from this page: the restaurant menu (or the home page)
  useEffect(() => { backHref.current = slug ? "/" + slug : "/"; }, [slug]);

  const load = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return; // no polling from background tabs
    try {
      const d = await getOrder(id, token);
      setData(d);
      // صوت تنبيه جوه الصفحة لما الحالة تتغير (الويب بوش لوحده مش مضمون يسمّع)
      const st = d && d.order ? d.order.status : null;
      if (statusChanged(prevStatus.current, st)) playAlert();
      if (st) prevStatus.current = st;
      if (d && d.order) {
        upsertDeviceOrder({ id, token, st: d.order.status, n: d.order.order_number, total: d.order.total, type: d.order.order_type, pay: d.order.payment_status, pm: d.order.payment_method });
        markOrdersSeen();
        if (isFinished(d.order.status)) removeActiveOrder(id);
        else addActiveOrder({ id, token, slug: (() => { try { const l = JSON.parse(store.get("menue:last", "null")); return l && l.id === id ? l.slug : undefined; } catch {} })() });
      }
      setErr("");
      setAt(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
    } catch (e) { if (e.status === 404 || e.status === 403) removeActiveOrder(id); setErr(t(e.code) !== e.code ? t(e.code) : t("err")); }
  }, [id, token]);

  useEffect(() => {
    // the restaurant this order came from: this device's own order row first (so an old order opened
    // from طلباتي goes back to its own restaurant), then the last order placed on this device
    setOwnSlug(null); // كل طلب بيبدأ من صفر: مفيش لوجو متسرّب من طلب قبله
    const row = deviceOrders().find((x) => x.id === id);
    // اللوجو بياخد بس المطعم المؤكد من سجل الطلب ده؛ تخمين "آخر طلب" للزرار بس، مش للوجو
    if (row && row.slug) { setSlug(row.slug); setOwnSlug(row.slug); return; }
    try { const l = JSON.parse(store.get("menue:last", "null")); if (l && l.slug) setSlug(l.slug); } catch {}
  }, [id]);
  useEffect(() => {
    setAvaSrc("/logo-tile.png"); // البداية دايمًا شعار سحابة
    if (!ownSlug) return;
    let alive = true;
    getMenu(ownSlug).then((d) => {
      const u = d && d.restaurant && d.restaurant.logo_url;
      if (alive && u) setAvaSrc(img(u, 128));
    }).catch(() => { /* مفيش لوجو: شعار سحابة يفضل مكانه */ });
    return () => { alive = false; };
  }, [id, ownSlug]);
  useEffect(() => {
    if (!id || !token) return;
    load();
    // الدورة بطيئة قصدًا: التحديث الحقيقى بيجى من البوش أو رجوع التاب أو أى أكشن.
    // بعد الدفع بسؤال أسرع شوية (٥ ثوانى) لحد ما الدفع يتأكد، وبعد ٣٠ ثانية يرجع لـ١٠.
    timer.current = setInterval(load, fromPay && !gaveUp ? 5000 : 10000);
    return () => clearInterval(timer.current);
  }, [id, token, load, fromPay, gaveUp]);
  // رجوع التاب أو رجوع الصفحة من الـbfcache: تحديث فورى بدل انتظار الدورة
  useEffect(() => {
    if (!id || !token) return;
    const wake = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("pageshow", wake);
    return () => { document.removeEventListener("visibilitychange", wake); window.removeEventListener("focus", wake); window.removeEventListener("pageshow", wake); };
  }, [id, token, load]);
  // بوش الويب: السيرفس وركر بيبلّغ التاب المفتوح، فحالة الطلب تتحدث لحظتها
  useEffect(() => {
    if (!id || !token) return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const onMsg = (e) => { const d = e && e.data ? e.data : {}; if (d.type === "ORDER_PUSH") load(); };
    navigator.serviceWorker.addEventListener("message", onMsg);
    return () => navigator.serviceWorker.removeEventListener("message", onMsg);
  }, [id, token, load]);
  useEffect(() => { if (!fromPay) return; const x = setTimeout(() => setGaveUp(true), 30000); return () => clearTimeout(x); }, [fromPay]);

  // المتصفحات ما بتسمحش بالصوت قبل تفاعل: أول لمسة أو ضغطة مفتاح بتفتح الصوت
  useEffect(() => {
    const u = () => unlockAlerts();
    window.addEventListener("pointerdown", u, { once: true });
    window.addEventListener("touchstart", u, { once: true, passive: true });
    window.addEventListener("keydown", u, { once: true });
    return () => { window.removeEventListener("pointerdown", u); window.removeEventListener("touchstart", u); window.removeEventListener("keydown", u); };
  }, []);

  useEffect(() => {
    if (!walletWait) { setWaitSec(0); return; }
    const x = setInterval(() => setWaitSec((n) => n + 1), 1000);
    return () => clearInterval(x);
  }, [walletWait]);

  const o = data && data.order;
  useEffect(() => { if (o && (o.status === "delivered" || o.status === "cancelled")) clearInterval(timer.current); }, [o]);

  const confirmReceived = async () => {
    if (busy) return;
    setBusy(true);
    try { await markReceived(id, token); removeActiveOrder(id); await load(); }
    catch (e) { setErr(t(e.code) !== e.code ? t(e.code) : t("err")); }
    setBusy(false);
  };

  const cancelIt = async () => {
    if (busy) return;
    setBusy(true);
    try { await cancelOrder(id, token); removeActiveOrder(id); setWalletWait(false); setAskCancel(false); await load(); }
    catch (e) { setAskCancel(false); setErr(t(e.code) !== e.code ? t(e.code) : t("err")); await load(); }
    setBusy(false);
  };

  // pay with the picked method; if it differs from the order's current one, switch the order first (same order, nothing re-typed)
  const retry = async () => {
    if (busy) return;
    setBusy(true);
    setAskCancel(false);
    try {
      const want = sel || o.payment_method;
      if (want !== o.payment_method) {
        await switchMethod(id, token, want);
        setWalletWait(false);
        if (want === "cash") { setErr(""); await load(); setBusy(false); return; }
      }
      const r = await payOrder(id, token, location.origin + "/return"); if (r.payment && r.payment.checkout_url) location.href = r.payment.checkout_url; else if (r.payment && r.payment.wallet_pending) { setErr(""); setWalletWait(true); } else setErr(t("err"));
      if (want !== o.payment_method) await load();
    } catch (e) { setWalletWait(false); setErr(t(e.code) !== e.code ? t(e.code) : t("err")); await load(); }
    setBusy(false);
  };

  // The checkout page sends the customer here with pay=1 for an online payment. The flag is dropped
  // from the address bar straight away, so a refresh or a back from the payment page can never pay twice.
  useEffect(() => {
    if (!autoPay) return;
    try { history.replaceState(null, "", "/order?id=" + encodeURIComponent(id) + "&token=" + encodeURIComponent(token)); } catch {}
  }, [autoPay, id, token]);

  // …then the payment starts by itself once the order is loaded (only while it is still waiting for payment).
  useEffect(() => {
    if (!autoPay || !o || payStarted.current) return;
    payStarted.current = true;
    if (o.status !== "new" || o.payment_status !== "pending" || o.payment_method === "cash") { setAutoPaying(false); return; }
    retry().finally(() => setAutoPaying(false));
  }, [autoPay, o]);

  // Coming back from the payment page, the browser's back would land on the payment page again.
  // One same-page entry catches it here, and back then leaves to the restaurant menu.
  useEffect(() => {
    if (!fromPay) return;
    try { history.pushState({ menuePayReturn: 1 }, "", location.href); } catch {}
    const onPop = () => { try { location.replace(backHref.current); } catch { location.href = backHref.current; } };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [fromPay]);

  if (!id || !token) return <main className="app"><div className="pad" style={{ paddingTop: "var(--sp-5)" }}><Link className="btn ghost" href="/">{t("back")}</Link></div></main>;
  if (!o && (fromPay || autoPay) && !err) return <PayScreen title={autoPay ? t("pay_go_t") : t("pay_chk_t")} sub={autoPay ? t("pay_go_s") : t("pay_chk_s")} secure={t("pay_secure")} brand={t("brand")} />;
  if (!o) return (
    <main className="app"><div className="pad" style={{ paddingTop: "var(--sp-5)" }}>
      {err ? <div className="err">{err}</div> : <><div className="skel" style={{ height: 110, borderRadius: 22 }} /><div className="skel" style={{ marginTop: "var(--sp-4)", height: 120, borderRadius: 18 }} /></>}
    </div></main>
  );
  if (autoPaying && !err) return <PayScreen title={t("pay_go_t")} sub={t("pay_go_s")} secure={t("pay_secure")} brand={t("brand")} />;

  const idx = FLOW.indexOf(o.status);
  const flow = o.order_type === "pickup" ? ["new", "confirmed", "preparing", "ready", "delivered"] : FLOW;
  const steps = o.status === "cancelled" ? [] : flow.filter((s) => !(o.order_type === "pickup" && s === "out_for_delivery"));
  const cash = o.payment_method === "cash";
  const paid = o.payment_status === "paid";
  // دفعة وصلت بمبلغ/عملة مش مطابقين: مش نجاح ومش فشل — تحت المراجعة، والطلب مش هيتحضّر لحد ما تخلص
  const review = o.payment_status === "under_review";
  const unpaidNew = !cash && !paid && o.status === "new"; // طلب أونلاين لسه ماتدفعش: مش طلب عادي، ده محتاج يتدفع أو يتلغي
  const failedPay = o.payment_status === "failed";
  const confirming = fromPay && !cash && !paid && !failedPay && o.status !== "cancelled" && !gaveUp;

  return (
    <main className="app">
      <div className="topbar"><div className="in">
        <Link className="iconbtn" href={slug ? "/" + slug : "/"} aria-label={t("back")} data-testid="back-menu" style={{ flex: "none" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ transform: lang === "ar" ? "scaleX(-1)" : "none" }}><path d="M15 18l-6-6 6-6" /></svg>
        </Link>
        <div className="brand"><div className="ava">{avaSrc ? <img src={avaSrc} alt="" style={{ objectFit: "contain" }} onError={() => setAvaSrc((cur) => (cur === "/logo-tile.png" ? null : "/logo-tile.png"))} /> : t("brand_letter")}</div><div><div className="nm">{t("order_no")} #{o.order_number}</div><div className="sub">{t("live")} · {t("updated")} {at}</div></div></div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle}>{t("lang")}</button>
      </div></div>

      <section className="status-hero">
        <div className="num">{o.order_type === "pickup" ? "🏬 " + t("pickup") : "🛵 " + t("delivery_t")}</div>
        <h1>{review ? t("pay_review") : unpaidNew ? t("pay_pending_t") : t("s_" + o.status)}</h1>
        <p style={{ opacity: 0.82, marginTop: "var(--sp-1)", fontSize: "var(--fs-sm)" }}>{review ? t("pay_review_s") : unpaidNew ? t("pay_pending_s") : t("d_" + o.status)}</p>
        {o.status === "cancelled" && o.cancellation_reason && <p style={{ marginTop: "var(--sp-2)", fontSize: "var(--fs-sm)", fontWeight: 700 }}>{t("cancel_reason_l")}: {cancelReasonText(o.cancellation_reason, t)}</p>}
        <div style={{ marginTop: "var(--sp-3)", display: "flex", gap: "var(--sp-2)", flexWrap: "wrap" }}>
          {o.status === "cancelled" ? <span className="pill bad">{t("s_cancelled")}</span> : review ? <span className="pill warn">⏳ {t("pay_review")}</span> : unpaidNew ? <span className="pill warn">💳 {t("pay_incomplete")}</span> : <span className="pill live">● {t("live")}</span>}
          {cash && !paid ? <span className="pill warn">💵 {o.order_type === "delivery" ? t("cash_due_d") : t("cash_due")}</span> : paid ? <span className="pill ok">✓ {t("paid")}</span> : null}
        </div>
      </section>

      {o.refund && (
        <div className="pad" style={{ marginTop: "var(--sp-3)" }}><div className={"paystate " + (o.refund.status === "succeeded" ? "ok" : o.refund.status === "failed" ? "bad" : "chk")}>
          <div className="ic">{o.refund.status === "succeeded" ? "✓" : o.refund.status === "failed" ? "!" : "⟳"}</div>
          <div>
            <h2>{o.refund.status === "succeeded" ? t("refund_ok_t") : o.refund.status === "failed" ? t("refund_failed_t") : t("refund_wait_t")}</h2>
            <p>{t("refund_amount")}: {money(o.refund.amount, t)}</p>
            <p>{o.refund.status === "succeeded" ? t("refund_ok_s") : o.refund.status === "failed" ? t("refund_failed_s") : t("refund_wait_s")}</p>
          </div>
        </div></div>
      )}

      {o.courier_name && (
        <div className="pad" style={{ marginTop: "var(--sp-3)" }}><div style={{ display: "flex", alignItems: "center", gap: "var(--sp-3)", padding: "var(--sp-3)", borderRadius: 16, border: "1px solid rgba(15,105,68,.22)" }}>
          <div style={{ fontSize: 20 }}>🛵</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: "var(--fs-sm)" }}>{t("courier_l")}: {o.courier_name}</div>
            {o.courier_phone && <a href={`tel:${o.courier_phone}`} dir="ltr" className="mute" style={{ fontSize: "var(--fs-xs)" }}>{o.courier_phone}</a>}
          </div>
        </div></div>
      )}

      {o.delivery_code && (
        <div className="pad" style={{ marginTop: "var(--sp-3)" }}><div style={{ display: "flex", alignItems: "center", gap: "var(--sp-3)", padding: "var(--sp-3)", borderRadius: 16, background: "linear-gradient(135deg,var(--acc-wash),var(--acc-soft))", border: "1px solid rgba(15,105,68,.22)" }}>
          <div style={{ width: 38, height: 38, borderRadius: "50%", background: "var(--acc)", color: "var(--card)", display: "grid", placeItems: "center", fontSize: 18, flex: "none" }}>🛵</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: "var(--fs-sm)" }}>{t("delivery_code_l")}</div>
            <div className="mute" style={{ fontSize: "var(--fs-xs)" }}>{t("delivery_code_h")}</div>
          </div>
          <div dir="ltr" style={{ display: "flex", gap: 4, flex: "none" }}>
            {String(o.delivery_code).split("").map((ch, i) => <span key={i} style={{ width: 28, height: 38, display: "grid", placeItems: "center", background: "var(--card)", border: "1px solid rgba(15,105,68,.25)", borderRadius: 9, fontSize: 21, fontWeight: 800, color: "var(--acc)" }}>{ch}</span>)}
          </div>
        </div></div>
      )}

      {!unpaidNew && <div className="pad"><OrderPushCard orderId={id} token={token} finished={o.status === "delivered" || o.status === "cancelled"} /></div>}

      {cash && !paid && o.status !== "cancelled" && (
        <div className="pad">
          <div className="cashbox">
            <div className="mute" style={{ fontWeight: 800, color: "var(--warn-ink)" }}>{t("cash_box_title")}</div>
            <div className="amt">{money(o.total, t)}</div>
            <div className="mute" style={{ color: "var(--warn-ink-2)", marginTop: 2 }}>{t("cash_box_note")}</div>
          </div>
        </div>
      )}

      {cash && !paid && o.status !== "cancelled" && !["out_for_delivery", "delivered"].includes(o.status) && (
        <div className="pad">
          {!askCancel
            ? <button className="btn ghost" disabled={busy} onClick={() => setAskCancel(true)}>{t("cancel_order")}</button>
            : <div className="cancelask"><div style={{ fontWeight: 800 }}>{t("cancel_ask")}</div><div className="mute">{t("cancel_note")}</div>
                <div style={{ display: "flex", gap: "var(--sp-2)", marginTop: "var(--sp-2)" }}>
                  <button className="btn danger" disabled={busy} onClick={cancelIt}>{t("cancel_yes")}</button>
                  <button className="btn ghost" disabled={busy} onClick={() => setAskCancel(false)}>{t("cancel_no")}</button>
                </div></div>}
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

      {!cash && !paid && !review && !confirming && o.status !== "cancelled" && (() => {
        const opts = (data.payment_methods && data.payment_methods.length ? data.payment_methods : [o.payment_method]).filter((m, i, a) => a.indexOf(m) === i);
        if (!opts.includes(o.payment_method)) opts.unshift(o.payment_method);
        const cur = sel && opts.includes(sel) ? sel : o.payment_method;
        const mm = String(Math.floor(waitSec / 60)), ss = String(waitSec % 60).padStart(2, "0");
        return (
          <div className="pad">
            {walletWait && o.payment_method === "wallet" && (
              <div className="walletwait" role="status" aria-live="polite">
                <div className="ww-top"><span className="ww-spin" /><div><h2>{t("ww_t")}</h2><p>{t("ww_s")}</p></div></div>
                <ol className="ww-steps"><li>{t("ww_1")}</li><li>{t("ww_2")}</li><li>{t("ww_3")}</li></ol>
                <div className="ww-foot"><span className="mute">{t("ww_timer")} {mm}:{ss}</span><button className="linkbtn" onClick={() => setWalletWait(false)}>{t("ww_change")}</button></div>
              </div>
            )}
            <div className="card">
              <div className="between"><span style={{ fontWeight: 800 }}>{t("payment_state")}</span><span className="pill warn">{o.payment_status === "failed" ? t("failed") : review ? t("pay_review_short") : t("pending")}</span></div>
              {opts.length > 1 && <>
                <div className="mute" style={{ marginTop: "var(--sp-3)", fontWeight: 700 }}>{t("pay_change")}</div>
                <div className="paychoose">
                  {opts.map((m) => (
                    <button key={m} className={"pay" + (cur === m ? " on" : "")} onClick={() => setSel(m)} disabled={busy} style={{ width: "100%" }}>
                      <span>{m === "cash" ? "💵 " + (o.order_type === "delivery" ? t("cash_due_d") : t("cash_due")) : m === "card" ? "💳 " + t("m_card") : "📱 " + t("m_wallet")}</span>
                    </button>
                  ))}
                </div>
              </>}
              <button className="btn" style={{ marginTop: "var(--sp-3)" }} disabled={busy} onClick={retry}>
                {cur === "cash" ? t("switch_cash") : (o.payment_status === "failed" && cur === o.payment_method ? t("retry_pay") : t("pay_now"))} · {money(o.total, t)}
              </button>
              {!askCancel
                ? <button className="btn ghost" style={{ marginTop: "var(--sp-2)" }} disabled={busy} onClick={() => setAskCancel(true)}>{t("cancel_order")}</button>
                : <div className="cancelask"><div style={{ fontWeight: 800 }}>{t("cancel_ask")}</div><div className="mute">{t("cancel_note")}</div>
                    <div style={{ display: "flex", gap: "var(--sp-2)", marginTop: "var(--sp-2)" }}>
                      <button className="btn danger" disabled={busy} onClick={cancelIt}>{t("cancel_yes")}</button>
                      <button className="btn ghost" disabled={busy} onClick={() => setAskCancel(false)}>{t("cancel_no")}</button>
                    </div></div>}
            </div>
          </div>
        );
      })()}

      {(o.order_type === "pickup" ? o.status === "ready" : o.status === "out_for_delivery" && o.delivery_by !== "sahaba") && (
        <div className="pad">
          <div className="card">
            <div className="mute" style={{ marginBottom: "var(--sp-3)" }}>{t("received_ask")}</div>
            <button className="btn btn-pulse" data-testid="received" disabled={busy} onClick={confirmReceived}>🎉 {t("received_btn")}</button>
          </div>
        </div>
      )}

      {steps.length > 0 && !unpaidNew && (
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
            {Number(o.tax_amount) > 0 && <div className="r"><span>{t("tax")}</span><span>{money(o.tax_amount, t)}</span></div>}
            {Number(o.delivery_fee) > 0 && <div className="r"><span>{t("delivery")}</span><span>{money(o.delivery_fee, t)}</span></div>}
            {Number(o.coupon_discount) > 0 && <div className="r"><span>{t("discount")}</span><span>−{money(o.coupon_discount, t)}</span></div>}
            <div className="r total"><span>{t("total")}</span><span data-testid="total">{money(o.total, t)}</span></div>
          </div>
          <div className="between" style={{ marginTop: "var(--sp-2)" }}>
            <span className="mute">{t("payment_state")}</span>
            <span className={paid ? "pill ok" : "pill warn"} data-testid="pay">{review ? "⏳ " + t("pay_review_short") : <>{o.payment_method === "cash" ? "💵 " : o.payment_method === "card" ? "💳 " : "📱 "}{paid ? t("paid") : cash ? (o.order_type === "delivery" ? t("cash_due_d") : t("cash_due")) : t("pending")}</>}</span>
          </div>
        </div>
        <Link className="btn ghost" style={{ marginTop: "var(--sp-3)" }} href={slug ? "/" + slug : "/"}>{t("back")}</Link>
      </div>
      {err && <div className="pad"><div className="err">{err}</div></div>}
    </main>
  );
}
// raw codes (store_cancelled, payment_timeout...) never reach the customer: known ones get a label, other codes show "system". Free text typed by the store is shown as written.
function cancelReasonText(code, t) {
  const c = String(code || "").trim();
  if (!c) return "";
  const k = "cr_" + c.toLowerCase().replace(/ /g, "_");
  const v = t(k);
  // كود معروف من أكوادنا: الترجمة العربية. نص كتبه المتجر: يظهر زي ما هو،
  // مش تسمية من عندنا ممكن تكون غلط.
  return v && v !== k ? v : c;
}

export default function Page() { return <Suspense fallback={null}><View /></Suspense>; }
