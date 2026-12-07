"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getOrder, payOrder, cancelOrder, switchMethod, markReceived, store, addActiveOrder, removeActiveOrder, upsertDeviceOrder, deviceOrders, orderToken, isFinished, markOrdersSeen } from "../../core/lib/api";
import { statusChanged, playAlert, unlockAlerts } from "../../core/lib/alerts";

// طلب واحد على الشاشة: التوكن، والقراءة من الخادم، والتحديث الدوري، والبوش، وسجل الجهاز.
// كل ما يخص الواجهة (الأزرار، شاشة الدفع، صندوق الإلغاء) بيفضل في الصفحة.
export default function useOrder({ id, urlToken, fromPay, t, sel, onAskCancel }) {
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

  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [walletWait, setWalletWait] = useState(false);
  const [waitSec, setWaitSec] = useState(0);
  const [at, setAt] = useState("");
  const [gaveUp, setGaveUp] = useState(false);
  const timer = useRef(null);
  const prevStatus = useRef(null); // آخر حالة شوفناها، عشان نعرف إمتى نضرب تنبيه صوتي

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

  // وصل لآخر حالة (اتسلّم أو اتلغى): مفيش داعي نسأل تاني
  const o = data && data.order;
  useEffect(() => { if (o && (o.status === "delivered" || o.status === "cancelled")) clearInterval(timer.current); }, [o]);

  // الأفعال: كل واحد نداء للخادم + إعادة قراءة، ورسالة خطأ مترجمة لو فشل.
  // تأكيد الاستلام: طلب الاستلام بيبعت كود الاستلام معاه، والسيرفر هو اللي بيتحقق منه.
  // لو الكود غلط أو ناقص بنرجّع رسالة جنب الخانات والزرار بيفضل شغال (مفيش قفل ولا صفحة تتكسر).
  const confirmReceived = async (pickupCode) => {
    if (busy) return { ok: false };
    setBusy(true);
    try { await markReceived(id, token, pickupCode); removeActiveOrder(id); await load(); setBusy(false); return { ok: true }; }
    catch (e) {
      const known = t(e.code) !== e.code;
      const msg = known ? t(e.code) : t("err");
      const codeErr = e.code === "PICKUP_CODE_INVALID" || e.code === "PICKUP_CODE_REQUIRED";
      if (!codeErr) setErr(msg);
      setBusy(false);
      return { ok: false, code: e.code, msg };
    }
  };

  const cancelIt = async () => {
    if (busy) return;
    setBusy(true);
    try { await cancelOrder(id, token); removeActiveOrder(id); setWalletWait(false); onAskCancel(false); await load(); }
    catch (e) { onAskCancel(false); setErr(t(e.code) !== e.code ? t(e.code) : t("err")); await load(); }
    setBusy(false);
  };

  // pay with the picked method; if it differs from the order's current one, switch the order first (same order, nothing re-typed)
  const retry = async () => {
    if (busy) return;
    setBusy(true);
    onAskCancel(false);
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

  return { token, data, err, setErr, busy, setBusy, walletWait, setWalletWait, waitSec, at, gaveUp, load, deviceOrders, confirmReceived, cancelIt, retry };
}
