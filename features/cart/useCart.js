"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { store, CART_OWNER_KEY } from "../../core/lib/api";
import { eff, lineUnit, missingGroups } from "../../core/lib/price";
import { sanitizeCart } from "../../core/lib/cartSanitize";

// سلة العميل: بتتخزن لكل مطعم لوحده في localStorage تحت "sahaba:cart:<slug>"،
// و"sahaba:cartOwner" بيفتكر مين صاحب السلة المليانة دلوقتي عشان نسأل العميل قبل ما نخلط مطعمين.
export const OWNER_KEY = CART_OWNER_KEY;

export default function useCart({ slug, menu, t, onAdded, onPick, onSwitch, onSoldOut }) {
  const [cart, setCart] = useState([]);
  // ٢٤ ديسمبر ٢٠٢٦: سلة محفوظة فيها سطر مشوّه بتخلّي الخادم يرجع أسعار أساسية بصمت — بننظّفها ونقول للعميل
  const [cleaned, setCleaned] = useState(0);

  // أول تحميل: بنقرا سلة المتجر ده بس، وبنرمي أي سطر مش مظبوط عشان سلة محفوظة بايظة ما توقعش الصفحة
  useEffect(() => {
    try {
      const raw = JSON.parse(store.get("sahaba:cart:" + slug, "[]"));
      const { cart: ok, removed } = sanitizeCart(raw);
      setCart(ok);
      if (removed > 0) {
        setCleaned(removed);
        // السلة المحفوظة تتحدّث فورًا عشان السطر المشوّه مايتكررش في كل تحميل
        try { store.set("sahaba:cart:" + slug, JSON.stringify(ok)); } catch {}
      }
    } catch {}
  }, [slug]);

  // اسم المتجر للمؤشر، من المنيو الحي — في ref عشان تحديث المنيو ما يكونش سبب في إعادة كتابة السلة
  const menuName = useRef("");
  useEffect(() => { if (menu && menu.restaurant && menu.restaurant.name) menuName.current = menu.restaurant.name; }, [menu]);

  // الحفظ: بيتكتب لما السلة نفسها تتغير بس — مش مع كل تحديث للمنيو.
  // قبل كده كان بيتكتب مع كل تحديث منيو (المنيو حي كل ٢٠ ثانية)، فأي تاب مفتوح على نفس المتجر
  // كان بيرجّع السلة اللي اتمسحت بعد طلب ناجح من تاب تاني — عيب ١٢ ديسمبر ٢٠٢٦: السلة بتفضل
  // مليانة بعد تأكيد الطلب. ومفيش كتابة لو القيمة اللي في التخزين زي ما هي.
  useEffect(() => {
    const key = "sahaba:cart:" + slug;
    const v = JSON.stringify(cart);
    try {
      if (store.get(key) !== v) store.set(key, v);
      const o = JSON.parse(store.get(OWNER_KEY, "null"));
      if (cart.length) {
        const owner = JSON.stringify({ slug, name: menuName.current || (o && o.slug === slug && o.name) || "" });
        if (store.get(OWNER_KEY) !== owner) store.set(OWNER_KEY, owner);
      } else if (o && o.slug === slug) store.del(OWNER_KEY);
    } catch {}
  }, [cart, slug]);

  // تاب تاني غيّر سلة نفس المتجر (أو مسحها بعد طلب ناجح): نتبع التخزين بدل ما نكتب فوقه بسلة قديمة
  useEffect(() => {
    const key = "sahaba:cart:" + slug;
    const onStorage = (e) => {
      if (e.key !== key) return;
      let next = [];
      try { const v = JSON.parse(e.newValue || "[]"); next = Array.isArray(v) ? v : []; } catch { next = []; }
      setCart(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [slug]);

  // صاحب السلة الحالية لو كان مطعم تاني وسلته لسه فيها حاجات. لو المؤشر مش موجود
  // (سلة من قبل الخاصية دي) أو باظ، بندوّر على أي سلة مليانة من مطعم تاني في التخزين.
  const otherCart = () => {
    try {
      const has = (s2) => { try { const c = JSON.parse(store.get("sahaba:cart:" + s2, "[]")); return Array.isArray(c) && c.length > 0; } catch { return false; } };
      let o = null;
      try { o = JSON.parse(store.get(OWNER_KEY, "null")); } catch {}
      if (o && o.slug && o.slug !== slug && has(o.slug)) return o;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith("sahaba:cart:") || k === OWNER_KEY) continue;
        const s2 = k.slice("sahaba:cart:".length);
        if (!s2 || s2 === slug) continue;
        if (has(s2)) return { slug: s2, name: (o && o.slug === s2 && o.name) || "" };
      }
      return null;
    } catch { return null; }
  };

  // توفر الصنف من المنيو الحي: الصنف المقفول مايتضافش للسلة من أي مسار (كارت، شيت، أو سلة قديمة)
  const availOf = (itemId) => {
    for (const c of (menu && menu.categories) || []) for (const i of c.items || []) if (i.id === itemId) return i.is_available !== false;
    return false;
  };

  // السلة بتفضل متوافقة مع المنيو الحي: صنف خلص بيتشال، وسعر اتغير بيتحدّث
  useEffect(() => {
    if (!menu) return;
    setCart((c) => {
      let changed = false;
      const kept = c.filter((l) => { const ok = availOf(l.item_id); if (!ok) { changed = true; onSoldOut(t("item_unavailable")); } return ok; });
      const next = kept.map((l) => { const u = lineUnit(menu, l); if (u != null && Math.abs(u - l.unit) > 0.001) { changed = true; return { ...l, unit: u }; } return l; });
      return changed ? next : c;
    });
  }, [menu]);

  const subtotal = useMemo(() => cart.reduce((s, l) => s + l.unit * l.qty, 0), [cart]);
  const count = cart.reduce((s, l) => s + l.qty, 0);

  const setQty = (key, d) => setCart((c) => c.flatMap((x) => (x.key === key ? (x.qty + d > 0 ? [{ ...x, qty: x.qty + d }] : []) : [x])));

  // الصنف اللي عليه مجموعة إضافات إجبارية مايتضافش من غير اختيار — من أي مسار (شيت أو بطاقة)
  const menuItem = (id) => {
    for (const c of (menu && menu.categories) || []) for (const i of c.items || []) if (i.id === id) return i;
    return null;
  };
  const addLine = (line) => {
    if (!availOf(line.item_id)) { onSoldOut(t("item_unavailable")); return; }
    const miss = missingGroups(menuItem(line.item_id), line.mods);
    if (miss.length) { onSoldOut(t("required_group") + ": " + miss.map((m) => m.group.name).join(" · ")); return; }
    if (cart.length === 0) { const o = otherCart(); if (o) { onSwitch({ owner: o, run: () => addLine(line) }); return; } }
    setCart((c) => {
      const k = line.item_id + "|" + (line.variant_id || "") + "|" + line.mods.slice().sort().join(",") + "|" + (line.notes || "");
      const i = c.findIndex((x) => x.key === k);
      if (i >= 0) return c.map((x, j) => (j === i ? { ...x, qty: x.qty + line.qty } : x));
      return [...c, { ...line, key: k }];
    });
    onAdded(); // شيت الصنف بيقفل بخطوته في الهيستوري
  };

  const hasOptions = (it) => (it.pricing_mode === "variants" && (it.variants || []).length > 0) || (it.modifier_groups || []).length > 0;

  // زرار الكارت: صنف بسيط بيتضاف على طول، وصنف ليه أحجام/إضافات بيفتح شيت التفاصيل.
  // بيرجع true لو اتضاف سطر، وfalse لو الشيت هو اللي اتفتح.
  const quickInc = (it, firstTap) => {
    if (it.is_available === false) { onSoldOut(t("item_unavailable")); return false; }
    if (hasOptions(it)) {
      const last = cart.filter((l) => l.item_id === it.id).slice(-1)[0];
      if (last && !firstTap) { setCart((c) => c.map((x) => (x.key === last.key ? { ...x, qty: x.qty + 1 } : x))); return true; }
      onPick(it);
      return false;
    }
    if (cart.length === 0) { const o = otherCart(); if (o) { onSwitch({ owner: o, run: () => quickInc(it, firstTap) }); return false; } }
    const line = { item_id: it.id, name: it.name, variant_id: null, mods: [], mod_names: [], unit: eff(it.base_price, it.sale_price), qty: 1, notes: "" };
    const k = it.id + "|||";
    setCart((c) => (c.some((x) => x.key === k) ? c.map((x) => (x.key === k ? { ...x, qty: x.qty + 1 } : x)) : [...c, { ...line, key: k }]));
    return true;
  };
  const quickDec = (it) => { const last = cart.filter((l) => l.item_id === it.id).slice(-1)[0]; if (last) setQty(last.key, -1); };

  return { cart, setCart, count, subtotal, cleaned, availOf, hasOptions, addLine, quickInc, quickDec, setQty, otherCart };
}
