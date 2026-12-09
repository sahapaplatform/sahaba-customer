"use client";
import { useEffect, useState } from "react";
import { store } from "../../core/lib/api";
import { pushSupport, enableOrderPush, refreshOrderPush, disablePush } from "../../core/lib/push";
import { installHint, isStandalone } from "../../core/lib/pwa";
import { useLang } from "../../core/lib/i18n";

// كارت الإشعارات على صفحة الطلب: بيظهر بعد ما الطلب يتعمل (أحسن وقت لطلب الإذن)،
// والعميل بيدوس زرار واحد بس. الإذن متفعّل خلاص = الطلب الجديد بيتربط بالاشتراك لوحده.
// "مش دلوقتي" بيسكت الطلب ده بس، مش الجهاز للأبد: أي طلب جديد بيسأل تاني
const OFF = (id) => "sahaba:push:off:" + id;

export default function OrderPushCard({ orderId, token, finished }) {
  const { t } = useLang();
  const [state, setState] = useState("hidden"); // hidden | ask | on | denied | failed
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!orderId || !token) return;
    if (finished) { setState("hidden"); return; }
    const s = pushSupport();
    if (s === "unsupported") { setState("hidden"); return; }
    // آيفون: الإشعارات بتشتغل بس بعد تثبيت التطبيق، فمن غير معنى نطلب إذن هنا
    const ios = installHint(typeof navigator !== "undefined" ? navigator.userAgent : "") === "ios";
    const installed = typeof window !== "undefined" && isStandalone(window.matchMedia("(display-mode: standalone)").matches, window.navigator.standalone === true);
    if (ios && !installed) { setState("hidden"); return; }
    if (s === "denied") { setState("denied"); return; }
    if (s === "granted") {
      setState("on");
      refreshOrderPush(orderId, token).then((r) => { if (r && r.reason === "no-subscription") setState("ask"); }).catch(() => {});
      return;
    }
    if (store.get(OFF(orderId)) === "1") { setState("hidden"); return; }
    setState("ask");
  }, [orderId, token, finished]);

  const turnOn = async () => {
    if (busy) return;
    setBusy(true);
    const r = await enableOrderPush(orderId, token);
    setBusy(false);
    if (r.ok) { store.del(OFF(orderId)); setState("on"); }
    else if (r.reason === "denied") setState("denied");
    else if (r.reason === "dismissed") setState("ask");
    else if (r.reason === "unsupported") setState("hidden");
    else setState("failed");
  };

  if (state === "hidden") return null;
  if (state === "on") {
    return (
      <div className="pushcard ok" data-testid="push-on">
        <span aria-hidden="true">🔔</span><span className="grow">{t("push_ok")}</span>
        <button className="linkbtn" onClick={async () => { setBusy(true); await disablePush(); setBusy(false); store.set(OFF(orderId), "1"); setState("hidden"); }} disabled={busy}>{t("push_off")}</button>
      </div>
    );
  }
  if (state === "denied") {
    return (
      <div className="pushcard note" data-testid="push-denied">
        <div className="pc-t"><span aria-hidden="true">🔔</span><span>{t("push_denied")}</span></div>
        <div className="pc-s">{t("push_denied_s")}</div>
      </div>
    );
  }
  return (
    <div className="pushcard ask" data-testid="push-ask">
      <div className="pc-t"><span aria-hidden="true">🔔</span><span>{t("push_ask_t")}</span></div>
      <div className="pc-s">{state === "failed" ? t("push_failed") : t("push_ask_s")}</div>
      <div className="pc-b">
        <button className="btn" disabled={busy} onClick={turnOn}>{busy ? t("working") : t("push_on")}</button>
        <button className="linkbtn" onClick={() => { store.set(OFF(orderId), "1"); setState("hidden"); }}>{t("push_later")}</button>
      </div>
    </div>
  );
}
