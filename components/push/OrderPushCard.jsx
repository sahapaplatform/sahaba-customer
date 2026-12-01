"use client";
import { useEffect, useState } from "react";
import { store } from "../../lib/api";
import { pushSupport, enableOrderPush, refreshOrderPush } from "../../lib/push";
import { useLang } from "../../lib/i18n";

// كارت الإشعارات على صفحة الطلب: بيظهر بعد ما الطلب يتعمل (أحسن وقت لطلب الإذن)،
// والعميل بيدوس زرار واحد بس. الإذن متفعّل خلاص = الطلب الجديد بيتربط بالاشتراك لوحده.
const OFF = "menue:push:off";

export default function OrderPushCard({ orderId, token, finished }) {
  const { t } = useLang();
  const [state, setState] = useState("hidden"); // hidden | ask | on | denied | failed
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!orderId || !token) return;
    const s = pushSupport();
    if (s === "unsupported") { setState("hidden"); return; }
    if (s === "denied") { setState("denied"); return; }
    if (s === "granted") { setState("on"); refreshOrderPush(orderId, token).catch(() => {}); return; }
    if (store.get(OFF) === "1" || finished) { setState("hidden"); return; }
    setState("ask");
  }, [orderId, token, finished]);

  const turnOn = async () => {
    if (busy) return;
    setBusy(true);
    const r = await enableOrderPush(orderId, token);
    setBusy(false);
    if (r.ok) { store.del(OFF); setState("on"); }
    else if (r.reason === "denied") setState("denied");
    else if (r.reason === "dismissed") setState("ask");
    else if (r.reason === "unsupported") setState("hidden");
    else setState("failed");
  };

  if (state === "hidden") return null;
  if (state === "on") {
    return <div className="pushcard ok" data-testid="push-on"><span aria-hidden="true">🔔</span><span>{t("push_ok")}</span></div>;
  }
  if (state === "denied") {
    return <div className="pushcard warn" data-testid="push-denied"><span aria-hidden="true">🔕</span><span>{t("push_denied")}</span></div>;
  }
  return (
    <div className="pushcard" data-testid="push-ask">
      <div className="pc-t"><span aria-hidden="true">🔔</span><span>{t("push_ask_t")}</span></div>
      <div className="pc-s">{state === "failed" ? t("push_failed") : t("push_ask_s")}</div>
      <div className="pc-b">
        <button className="btn" disabled={busy} onClick={turnOn}>{busy ? t("working") : t("push_on")}</button>
        <button className="linkbtn" onClick={() => { store.set(OFF, "1"); setState("hidden"); }}>{t("push_later")}</button>
      </div>
    </div>
  );
}
