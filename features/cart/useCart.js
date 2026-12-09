"use client";
import { useEffect, useMemo, useState } from "react";
import { store } from "../../core/lib/api";
import { eff, lineUnit } from "../../core/lib/price";

// سلة العميل: بتتخزن لكل مطعم لوحده في localStorage تحت "sahaba:cart:<slug>"،
// و"sahaba:cartOwner" بيفتكر مين صاحب السلة المليانة دلوقتي عشان نسأل العميل قبل ما نخلط مطعمين.
export const OWNER_KEY = "sahaba:cartOwner";

export default function useCart({ slug, menu, t, onAdded, onPick, onSwitch, onSoldOut }) {
  const [cart, setCart] = useState([]);

  // أول تحميل: بنقرا سلة المتجر ده بس، وبنرمي أي سطر مش مظبوط عشان سلة محفوظة بايظة ما توقعش الصفحة
  useEffect(() => {
    try {
      const raw = JSON.parse(store.get("sahaba:cart:" + slug, "[]"));
      const ok = Array.isArray(raw) ? raw.filter((l) => l && typeof l.key === "string" && typeof l.item_id === "string" && Number.isFinite(Number(l.unit)) && Number.isInteger(l.qty) && l.qty > 0 && l.qty < 100 && Array.isArray(l.mods)) : [];
      setCart(ok);
    } catch {}
  }, [slug]);

  // الحفظ: كل تغيير في السلة بيتكتب لمفتاح المتجر ده، والمؤشر بيتحدّث أو يتشال لما السلة تفضى
  useEffect(() => {
    store.set("sahaba:cart:" + slug, JSON.stringify(cart));
    try {
      const o = JSON.parse(store.get(OWNER_KEY, "null"));
      if (cart.length) store.set(OWNER_KEY, JSON.stringify({ slug, name: (menu && menu.restaurant && menu.restaurant.name) || (o && o.slug === slug && o.name) || "" }));
      else if (o && o.slug === slug) store.del(OWNER_KEY);
    } catch {}
  }, [cart, slug, menu]);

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

  const addLine = (line) => {
    if (!availOf(line.item_id)) { onSoldOut(t("item_unavailable")); return; }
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

  return { cart, setCart, count, subtotal, availOf, hasOptions, addLine, quickInc, quickDec, setQty, otherCart };
}
