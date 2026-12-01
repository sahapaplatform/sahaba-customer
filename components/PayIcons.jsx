"use client";
import { payMethods } from "../lib/card";

// The payment methods a restaurant accepts, as small line icons on the restaurant card and the
// restaurant page header. Only the methods the admin turned on are drawn; none means no row.
// The label is the same word the checkout uses (pay_cash / pay_card / pay_wallet).
const S = { viewBox: "0 0 24 24", "aria-hidden": "true" };
// colored icons (a green banknote, a blue bank card, an orange wallet), one tinted chip each
const ICONS = {
  cash: <svg {...S}><rect x="2" y="6" width="20" height="12" rx="2.5" fill="#1E9E5A" /><circle cx="12" cy="12" r="3.2" fill="#C9F2D9" /><circle cx="5.8" cy="12" r="1" fill="#C9F2D9" /><circle cx="18.2" cy="12" r="1" fill="#C9F2D9" /></svg>,
  card: <svg {...S}><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#2F6BEA" /><rect x="2" y="8.2" width="20" height="3" fill="#0E2E7A" /><rect x="4.5" y="14" width="6" height="2" rx="1" fill="#FFC83D" /></svg>,
  wallet: <svg {...S}><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17a1.5 1.5 0 0 1 1.5 1.5V8" fill="#F59E0B" /><rect x="2.5" y="7.5" width="19" height="12" rx="2.8" fill="#F97316" /><rect x="14" y="11.5" width="7.5" height="4.5" rx="2.2" fill="#FFE2B8" /><circle cx="16.4" cy="13.75" r="1" fill="#F97316" /></svg>,
};
const TINT = { cash: "#E6F6EC", card: "#E6EEFD", wallet: "#FFF0E0" };

export default function PayIcons({ r, t, className = "" }) {
  const list = payMethods(r);
  if (!list.length) return null;
  return (
    <span className={"payicons " + className}>
      {list.map((m) => (
        <span key={m} className="payicon" style={{ background: TINT[m] }} title={t("pay_" + m)} aria-label={t("pay_" + m)}>{ICONS[m]}</span>
      ))}
    </span>
  );
}
