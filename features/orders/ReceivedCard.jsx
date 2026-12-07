"use client";
import { useRef, useState } from "react";

// زرار «استلمت الطلب»: لطلب الاستلام بيسأل عن كود الاستلام (٤ أرقام) وبيبعته مع التأكيد،
// والسيرفر هو اللي بيتحقق. لو الطلب قديم ومفيش كود، الزرار بيعمل زي الأول من غير كود.
export default function ReceivedCard({ code, busy, onConfirm, t }) {
  const need = !!code;
  const [asking, setAsking] = useState(false);
  const [d, setD] = useState(["", "", "", ""]);
  const [msg, setMsg] = useState("");
  const boxes = useRef([]);
  const focus = (i) => { const el = boxes.current[i]; if (el) el.focus(); };
  const put = (i, v) => setD((old) => old.map((x, j) => (j === i ? v : x)));

  const typed = (i) => (e) => {
    const v = String(e.target.value || "").replace(/\D/g, "").slice(-1);
    put(i, v);
    setMsg("");
    if (v && i < 3) focus(i + 1);
  };
  const key = (i) => (e) => { if (e.key === "Backspace" && !d[i] && i > 0) focus(i - 1); };
  const paste = (e) => {
    const txt = e.clipboardData && e.clipboardData.getData ? e.clipboardData.getData("text") : "";
    const v = String(txt || "").replace(/\D/g, "").slice(0, 4);
    if (!v) return;
    e.preventDefault();
    const next = ["", "", "", ""];
    v.split("").forEach((ch, j) => { next[j] = ch; });
    setD(next);
    setMsg("");
    focus(Math.min(v.length, 3));
  };

  const go = async () => {
    const v = d.join("");
    if (need && v.length < 4) { setMsg(t("PICKUP_CODE_REQUIRED")); return; }
    const r = await onConfirm(need ? v : null);
    if (r && !r.ok) setMsg(r.msg || t("err"));
  };

  return (
    <div className="pad">
      <div className="card">
        {!asking ? (
          <>
            <div className="mute" style={{ marginBottom: "var(--sp-3)" }}>{t("received_ask")}</div>
            <button className="btn btn-pulse" data-testid="received" disabled={busy} onClick={() => (need ? setAsking(true) : go())}>🎉 {t("received_btn")}</button>
          </>
        ) : (
          <>
            <div style={{ fontWeight: 800 }}>{t("pickup_code_l")}</div>
            <div className="mute" style={{ fontSize: "var(--fs-xs)", margin: "2px 0 var(--sp-3)" }}>{t("pickup_enter_h")}</div>
            <div dir="ltr" style={{ display: "flex", gap: 6, justifyContent: "center" }}>
              {[0, 1, 2, 3].map((i) => (
                <input key={i} ref={(el) => { boxes.current[i] = el; }} data-testid={"pickup-digit-" + i} value={d[i]} onChange={typed(i)} onKeyDown={key(i)} onPaste={paste}
                  inputMode="numeric" autoComplete="one-time-code" maxLength={1} aria-label={t("pickup_code_l")}
                  style={{ width: 48, height: 58, textAlign: "center", fontSize: 28, fontWeight: 800, color: "var(--acc)", background: "var(--card)", border: "1px solid rgba(15,105,68,.25)", borderRadius: 12 }} />
              ))}
            </div>
            {msg ? <div className="err" style={{ marginTop: "var(--sp-2)" }} data-testid="pickup-msg">{msg}</div> : null}
            <div style={{ display: "flex", gap: "var(--sp-2)", marginTop: "var(--sp-3)" }}>
              <button className="btn" data-testid="pickup-confirm" disabled={busy} onClick={go}>{t("pickup_enter_btn")}</button>
              <button className="btn ghost" disabled={busy} onClick={() => { setAsking(false); setMsg(""); }}>{t("pickup_enter_back")}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
