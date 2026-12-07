"use client";
// كود الاستلام: بيتولد مع طلب الاستلام، والمكان بيدخله قبل ما يقفل الطلب.
// السيرفر هو اللي بيتحقق منه؛ الموقع بيعرضه بس. لو الحقل رجع فاضي، البلوك مبيظهرش خالص.
export default function PickupCode({ code, done, t }) {
  if (!code) return null;
  return (
    <div className="pad" style={{ marginTop: "var(--sp-3)", opacity: done ? 0.45 : 1 }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--sp-3)", padding: "var(--sp-3)", borderRadius: 16, background: "linear-gradient(135deg,var(--acc-wash),var(--acc-soft))", border: "1px solid rgba(15,105,68,.22)" }}>
        <div style={{ width: 38, height: 38, borderRadius: "50%", background: "var(--acc)", color: "var(--card)", display: "grid", placeItems: "center", fontSize: 18, flex: "none" }}>🏬</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: "var(--fs-sm)" }}>{t("pickup_code_l")}</div>
          <div className="mute" style={{ fontSize: "var(--fs-xs)" }}>{t("pickup_code_h")}</div>
        </div>
        <div dir="ltr" style={{ display: "flex", gap: 5, flex: "none" }}>
          {String(code).split("").map((ch, i) => (
            <span key={i} style={{ width: 38, height: 50, display: "grid", placeItems: "center", background: "var(--card)", border: "1px solid rgba(15,105,68,.25)", borderRadius: 11, fontSize: 28, fontWeight: 800, color: "var(--acc)" }}>{ch}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
