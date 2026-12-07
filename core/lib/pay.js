// طرق الدفع اللي المتجر بيقبلها فعلًا.
// السيرفر ممكن يرجّع مصفوفة مفلترة (payment_methods)، وإلا بنقرا الأعلام
// accepts_cash / accepts_card / accepts_wallet من صف المتجر.
// لو مفيش أي معلومة، بنرجّع مصفوفة فاضية — مش بنخمّن إن الكاش متاح.
const ALL = ["cash", "card", "wallet"];

export function paymentMethods(restaurant, list) {
  if (Array.isArray(list) && list.length) {
    return ALL.filter((m) => list.includes(m));
  }
  const r = restaurant || {};
  const flags = {
    cash: r.accepts_cash,
    card: r.accepts_card,
    wallet: r.accepts_wallet,
  };
  const known = ALL.some((m) => typeof flags[m] === "boolean");
  if (!known) return [];
  return ALL.filter((m) => flags[m] === true);
}

// سطر واحد محايد تحت الإجمالي لما المتجر بيقبل طريقة واحدة بس. مفيش أي سبب مكتوب.
export function paymentOnlyKey(methods) {
  if (!Array.isArray(methods) || methods.length !== 1) return "";
  const m = methods[0];
  return m === "cash" ? "pay_only_cash" : m === "card" ? "pay_only_card" : m === "wallet" ? "pay_only_wallet" : "";
}
