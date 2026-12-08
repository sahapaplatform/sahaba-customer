"use client";
import { useEffect, useState } from "react";
import { quote } from "../../core/lib/api";
import { errText } from "../../core/lib/errs";

// بنود الطلب زي ما السيرفر بيستقبلها. الاقتباس والطلب بيستخدموا نفس الدالة، فالأرقام تبقى واحدة.
export const orderItems = (cart) => cart.map((l) => ({ menu_item_id: l.item_id, variant_id: l.variant_id || undefined, quantity: l.qty, modifier_option_ids: l.mods, item_notes: l.notes || undefined }));

// بودي الاقتباس: نفس بودي الطلب بالظبط، عشان الاقتباس يحسب اللي الطلب هيتحسب بيه.
export function quoteBody({ slug, type, point, cart, code }) {
  const b = { slug, order_type: type, items: orderItems(cart) };
  if (type === "delivery" && point) { b.delivery_lat = point.lat; b.delivery_lng = point.lng; }
  if (code) b.coupon_code = code;
  return b;
}

// اقتباس السعر من السيرفر — المصدر الوحيد لأي رقم فلوس في الشيك أوت.
// q: الاقتباس · qErr: رسالة الفشل · slow: الاقتباس اتأخر أكتر من ثانية (الواجهة تعرض skeleton).
export default function useQuote({ slug, type, point, cart, applied, t, lang = "ar" }) {
  const [q, setQ] = useState(null);
  const [qErr, setQErr] = useState("");
  const [qErrCode, setQErrCode] = useState("");
  const [slow, setSlow] = useState(false);
  const body = (code) => quoteBody({ slug, type, point, cart, code });

  // اقتباس جديد كل ما نوع الطلب أو نقطة التوصيل أو الكوبون المقبول يتغيّر
  useEffect(() => {
    if (type === "delivery" && !point) { setQ(null); setQErr(""); return; }
    let live = true;
    const id = setTimeout(() => {
      quote(body(applied))
        .then((r) => { if (live) { setQ(r); setQErr(""); setQErrCode(""); } })
        .catch((e) => { if (live) { setQ(null); setQErr(errText(t, e, "quote_failed", lang)); setQErrCode((e && e.code) || ""); } });
    }, 150);
    return () => { live = false; clearTimeout(id); };
  }, [type, point && point.lat, point && point.lng, applied]);

  // اقتباس متأخر أكتر من ثانية: skeleton بدل نص ثابت، عشان الشيك أوت مايبانش واقف
  useEffect(() => {
    if (q || qErr) { setSlow(false); return; }
    const id = setTimeout(() => setSlow(true), 1000);
    return () => clearTimeout(id);
  }, [q, qErr]);

  // اقتباس من غير ما نلمس الحالة (الإرسال بيقارن السعر بيه قبل إنشاء الطلب)
  const fetchQuote = (code) => quote(body(code));
  const applyQuote = (r) => { setQ(r); setQErr(""); setQErrCode(""); };

  return { q, qErr, qErrCode, slow, fetchQuote, applyQuote, setQErr };
}
