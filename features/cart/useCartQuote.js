"use client";
import { useEffect, useRef, useState } from "react";
import { quote } from "../../core/lib/api";
import { orderItems } from "../checkout/useQuote";
import { cartMoney, offerAmount, grossSubtotal } from "../../core/lib/cartTotals";

// اقتباس السلة من السيرفر — نفس مصدر رقم الإتمام والطلب.
// عيب ١٣ ديسمبر ٢٠٢٦: السلة كانت بتحسب محليًا (سعر محفوظ وقت الإضافة) والإتمام بياخد رقم
// السيرفر، فعميل شاف ١٩٠ في السلة و١٦٠ في الإتمام من غير أي سطر خصم. القاعدة الجديدة:
// مفيش رقم إجمالي بيتعرض غير اللي راجع من السيرفر؛ ولو لسه مجاش، الواجهة بتقول «جاري الحساب».
export default function useCartQuote({ slug, cart, onChanged }) {
  const [q, setQ] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const firedRef = useRef(0);
  const sig = cart.map((l) => `${l.key}:${l.qty}:${l.unit}`).join("|");

  useEffect(() => {
    if (!cart.length) { setQ(null); setErr(""); setBusy(false); return undefined; }
    let live = true;
    setBusy(true);
    const id = setTimeout(() => {
      quote({ slug, order_type: "pickup", items: orderItems(cart) })
        .then((r) => { if (!live) return; setQ(r); setErr(""); setBusy(false); })
        .catch(() => { if (!live) return; setErr("quote_failed"); setBusy(false); });
    }, 120);
    return () => { live = false; clearTimeout(id); };
  }, [slug, sig]);

  const money = cartMoney(q, cart);
  // الأسعار اتغيّرت عن السلة: نطلب منيو جديد عشان السطور تتسعّر من جديد (مرة كل ١٠ ثواني كحد أقصى)
  useEffect(() => {
    if (!money.changed || busy || !onChanged) return;
    const now = Date.now();
    if (now - firedRef.current < 10000) return;
    firedRef.current = now;
    onChanged();
  }, [money.changed, busy]);

  return { quote: q, busy, err, discount: offerAmount(q), gross: q ? grossSubtotal(q) : null, ...money };
}
