"use client";
import { payMethods } from "../lib/card";

// The payment methods a restaurant accepts, as small line icons on the restaurant card and the
// restaurant page header. Only the methods the admin turned on are drawn; none means no row.
// The label is the same word the checkout uses (pay_cash / pay_card / pay_wallet).
const S = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" };
const ICONS = {
  cash: <svg {...S}><rect x="2.5" y="6" width="19" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.6" /><path d="M6 10v4M18 10v4" /></svg>,
  card: <svg {...S}><rect x="2.5" y="5.5" width="19" height="13" rx="2.5" /><path d="M2.5 10h19" /><path d="M6 14.5h3" /></svg>,
  wallet: <svg {...S}><path d="M3.5 8.5A2.5 2.5 0 0 1 6 6h11a2 2 0 0 1 2 2v1" /><rect x="3.5" y="8.5" width="17" height="10" rx="2.5" /><path d="M16.5 13.5h1.5" /></svg>,
};

export default function PayIcons({ r, t, className = "" }) {
  const list = payMethods(r);
  if (!list.length) return null;
  return (
    <span className={"payicons " + className}>
      {list.map((m) => (
        <span key={m} className="payicon" title={t("pay_" + m)} aria-label={t("pay_" + m)}>{ICONS[m]}</span>
      ))}
    </span>
  );
}
