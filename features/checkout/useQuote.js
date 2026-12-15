"use client";
import { useEffect, useState } from "react";
import { quote } from "../../core/lib/api";
import { errText } from "../../core/lib/errs";
import { currentQuote, quoteSignature } from "../../core/lib/quoteGate";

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
// الاقتباس مربوط ببصمة طلبه: نوع الاستلام أو النقطة أو الكوبون أو بنود السلة ما يتغيّروش،
// الاقتباس القديم ما يفضلش معروض (رقم غلط على الشاشة أسوأ من «جاري الحساب»).
export default function useQuote({ slug, type, point, cart, applied, t, lang = "ar" }) {
  const sig = quoteSignature({ type, point, applied, items: orderItems(cart) });
  const [state, setState] = useState({ sig: "", q: null, err: "", code: "" });
  const [slow, setSlow] = useState(false);
  const body = (code) => quoteBody({ slug, type, point, cart, code });

  // اقتباس جديد كل ما نوع الطلب أو نقطة التوصيل أو الكوبون المقبول أو بنود السلة يتغيّر
  useEffect(() => {
    if (type === "delivery" && !point) { setState({ sig, q: null, err: "", code: "" }); return undefined; }
    let live = true;
    const id = setTimeout(() => {
      quote(body(applied))
        .then((r) => { if (live) setState({ sig, q: r, err: "", code: "" }); })
        .catch((e) => { if (live) setState({ sig, q: null, err: errText(t, e, "quote_failed", lang), code: (e && e.code) || "" }); });
    }, 150);
    return () => { live = false; clearTimeout(id); };
  }, [sig]);

  const cur = currentQuote(state, sig);
  const q = cur.q;
  const qErr = cur.err;
  const qErrCode = cur.code;

  // اقتباس متأخر أكتر من ثانية: skeleton بدل نص ثابت، عشان الشيك أوت مايبانش واقف
  useEffect(() => {
    if (q || qErr) { setSlow(false); return undefined; }
    const id = setTimeout(() => setSlow(true), 1000);
    return () => clearTimeout(id);
  }, [q, qErr]);

  // اقتباس من غير ما نلمس الحالة (الإرسال بيقارن السعر بيه قبل إنشاء الطلب)
  const fetchQuote = (code) => quote(body(code));
  const applyQuote = (r) => setState({ sig, q: r, err: "", code: "" });
  const setQErr = (msg) => setState({ sig, q: null, err: msg, code: "" });

  return { q, qErr, qErrCode, slow, fetchQuote, applyQuote, setQErr };
}
