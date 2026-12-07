"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fcatsKey, getAdsPick, getFoodCategories, getRestaurants, getStoreTypes, peek, restKey, stypesKey } from "../../core/lib/api";
import { adBlockItems } from "../../core/lib/ads";
import { activeTypes, catsInType, matchesType, pickType, showTypeBar } from "../../core/lib/storetypes";
import { getPoint, gpsPosition, pointQuery, samePoint, savePoint } from "../../core/lib/point";

// نفس القايمة؟ منع إعادة رسم كل الكروت كل ما الـ poll يرجع نفس البيانات
const sameList = (a, b) => {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
};

// بلوك المتاجر المميزة: مواضع معتمدة من أحمد ٣:٤٨ — [0, 6, 13]، وكل بلوك لحد ٢٠ متجر.
export const AD_AT = [6, 13];    // بعد كام كارت عادى يبدأ البلوك التالى (١ = أول كارت)
export const AD_BLOCK = 20;      // حجم البلوك: ٢٠ متجر (قرار أحمد ٣:٤٧)
export const AD_MAX_BLOCKS = 3;  // سقف البلوكات: واحد فوق + اتنين بين الكروت = ٦٠ متجر أقصى

// كل بيانات الصفحة الرئيسية: موقع العميل، المتاجر اللي بتوصّل له، تصنيفات الأكل،
// أنواع المتاجر، وبلوك المتاجر المميزة. الرسم كله في الصفحة.
export default function useRestaurants({ t, cat, stype, onNeedPoint }) {
  const [point, setPoint] = useState(null);      // موقع العميل { lat, lng, src }
  const [busy, setBusy] = useState(true);        // بنحدد الموقع (محفوظ أو GPS)
  const [locMsg, setLocMsg] = useState(null);
  const [list, setList] = useState(null);
  const [listErr, setListErr] = useState("");
  // zone_covered من الـ API: false = العميل بره كل مناطق التغطية المفتوحة (مناطق التشغيل، ٧ ديسمبر ٢٠٢٦)
  const [zoneOk, setZoneOk] = useState(null);
  const [fcats, setFcats] = useState(null); // null لسه بيحمل، مصفوفة تمام، "err" لو التحميل فشل (القايمة بتظهر من غير دواير)
  const [stypes, setStypes] = useState(null); // التصنيفات الرئيسية (أنواع المتاجر) من الأدمن
  const [ads, setAds] = useState([]);          // بلوك المتاجر المميزة (فاضى = مفيش بلوك خالص)
  const [adTitle, setAdTitle] = useState("");    // عنوان البلوك من إعدادات الأدمن (فاضى = من غير عنوان)

  // الموقع بيتحدد لوحده من الـ GPS؛ العميل بيصححه بسحب الدبوس (src = "pin") وساعتها بيفضل محفوظ ومابنغيّروش.
  // لو المتصفح رفض أو الإشارة ضعيفة: الخريطة بتفتح والعميل يحط الدبوس بنفسه.
  const applyPoint = useCallback((p) => {
    const v = savePoint(p);
    if (v) setPoint((cur) => (samePoint(cur, v) && cur.src === v.src ? cur : v));
  }, []);
  useEffect(() => {
    let live = true;
    const saved = getPoint();
    if (saved) { setPoint(saved); setBusy(false); }
    if (saved && saved.src === "pin") return () => { live = false; };
    gpsPosition().then((g) => {
      if (!live) return;
      setBusy(false);
      if (g) applyPoint({ ...g, src: "gps" });
      else if (!saved) { setLocMsg({ ok: false, text: t("location_failed") }); onNeedPoint(); }
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The list is the stores whose delivery radius covers the customer's point, nearest first.
  // The list is live: an admin edit (new store, new logo, open/closed) shows when the tab comes back
  // into view and within a few seconds while the page is on screen.
  useEffect(() => {
    if (!point) { setList(null); setListErr(""); return; }
    let live = true;
    setListErr("");
    const q = pointQuery(point);
    const hit = peek(restKey(q), 5000);
    setList(hit ? hit.restaurants || [] : null);
    if (hit) setZoneOk(hit.zone_covered !== false);
    const load = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      getRestaurants(q)
        .then((r) => {
          if (!live) return;
          const next = r.restaurants || [];
          setList((cur) => (sameList(cur, next) ? cur : next));
          setZoneOk(r.zone_covered !== false);
          setListErr("");
        })
        .catch((e) => { if (live) { setList((l) => l || []); setListErr(t(e.code) !== e.code ? t(e.code) : t("err")); } });
    };
    load();
    const iv = setInterval(load, 30000);
    const wake = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("pageshow", wake);
    return () => {
      live = false;
      clearInterval(iv);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
      window.removeEventListener("pageshow", wake);
    };
  }, [point && point.lat, point && point.lng]);

  // تصنيفات الأكل من الأدمن
  useEffect(() => {
    let live = true;
    const q = {};
    const hit = peek(fcatsKey(q), 30000);
    if (hit) setFcats(hit.categories || []);
    getFoodCategories(q)
      .then((r) => { if (live) setFcats(r.categories || []); })
      .catch(() => { if (live) setFcats((v) => (Array.isArray(v) ? v : "err")); });
    return () => { live = false; };
  }, []);

  // التصنيفات الرئيسية (أنواع المتاجر: مطاعم، ماركت، صيدلية...) - المفعّل بس بيرجع من الـ API
  useEffect(() => {
    let live = true;
    const hit = peek(stypesKey(), 30000);
    if (hit) setStypes(hit.store_types || []);
    getStoreTypes()
      .then((r) => { if (live) setStypes(r.store_types || []); })
      .catch(() => { if (live) setStypes((v) => (Array.isArray(v) ? v : [])); });
    return () => { live = false; };
  }, []);

  // التصنيف الرئيسي (نوع المتجر): الشريط بيظهر لما يبقى فيه أكتر من نوع مفعّل،
  // والقايمة والدواير بيتفلتروا على النوع المختار. بنوع واحد الشكل زي ما هو بالظبط.
  const types = useMemo(() => activeTypes(stypes), [stypes]);
  const typeId = pickType(types, stype);
  const typeBar = showTypeBar(types);
  const typeDefault = types.length ? types[0].id : "";
  const inType = useMemo(
    () => (list || []).filter((r) => matchesType(r, typeId, typeDefault)),
    [list, typeId, typeDefault]
  );
  // التصنيفات الفرعية: بتاعة النوع المختار بس، واللي ليها متاجر في القايمة الحالية
  const serverCats = Array.isArray(fcats);
  const visibleCats = useMemo(() => {
    if (!serverCats) return [];
    const ids = new Set();
    inType.forEach((r) => (r.food_category_ids || []).forEach((id) => ids.add(id)));
    return catsInType(fcats, typeId).filter((c) => ids.has(c.id));
  }, [fcats, inType, serverCats, typeId]);
  const activeCat = serverCats && visibleCats.some((c) => c.id === cat) ? cat : "";
  const shown = useMemo(
    () => (serverCats ? inType.filter((r) => !activeCat || (r.food_category_ids || []).includes(activeCat)) : inType),
    [inType, activeCat, serverCats]
  );

  // بلوك المتاجر المميزة: نداء منفصل تماماً عن /restaurants، ومبلمسش public_restaurants.
  // فشل أو نتيجة فاضية = صفر أثر على الصفحة: مفيش spinner ومفيش مساحة محجوزة.
  const catsKey = (activeCat ? [activeCat] : visibleCats.slice(0, 6).map((c) => c.id)).join(",");
  const shownKey = shown.map((r) => r.id).join(",");
  // فتح/قفل أى متجر بيغيّر البصمة دى، فالبلوك بيطلب من السيرفر من جديد: متجر اتقفل إعلانه
  // بيختفى على طول (فلتر lib/ads.js)، ولما يفتح تانى إعلانه بيرجع من غير ما العميل يعمل ريفريش.
  const openKey = shown.map((r) => (r.is_open_for_orders ? "1" : "0")).join("");
  useEffect(() => {
    if (!point || !shownKey || !catsKey) { setAds([]); setAdTitle(""); return; }
    let live = true;
    const ids = shownKey.split(",");
    const blocks = Math.min(AD_MAX_BLOCKS, 1 + AD_AT.filter((n) => ids.length >= n).length);
    const limit = Math.min(AD_MAX_BLOCKS * AD_BLOCK, blocks * AD_BLOCK);
    const cats = catsKey.split(",");
    const perCat = activeCat ? limit : Math.ceil(limit / Math.max(cats.length, 1));
    Promise.all(cats.map((c) => getAdsPick(c, point, perCat, ids).catch(() => null)))
      .then((res) => {
        if (!live) return;
        const seen = new Set();
        const out = [];
        let ttl = null;
        for (const r of res) {
          if (ttl === null && r && typeof r.title === "string") ttl = r.title;
          for (const x of (r && r.campaigns) || []) {
            const id = x && x.restaurant && x.restaurant.id;
            if (!id || seen.has(id)) continue;
            seen.add(id);
            out.push(x);
          }
        }
        setAds(out);
        setAdTitle(ttl ?? "");
      })
      .catch(() => { if (live) { setAds([]); setAdTitle(""); } });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownKey, openKey, catsKey, activeCat, point && point.lat, point && point.lng]);
  // الصف الكامل للمتجر من القايمة نفسها (فيه الرسوم والحالة والخصومات) بدل الحقول المختصرة من ads/pick
  const byId = useMemo(() => new Map(shown.map((r) => [r.id, r])), [shown]);
  // المتجر المقفول مبيظهرش فى البلوك خالص (lib/ads.js): البلوك بياخد صفوف القايمة الفاتحة بس
  const adItems = useMemo(() => adBlockItems(ads, byId), [ads, byId]);
  // اللى اتشال من البلوك (متجر مقفول) مبيتشالش من القايمة العادية
  const adIds = useMemo(() => new Set(adItems.map((x) => x.r.id)), [adItems]);
  // المتجر المميز مبيتكررش فى القايمة العادية: بيتشال منها فى العميل بالـid
  const plain = useMemo(() => shown.filter((r) => !adIds.has(r.id)), [shown, adIds]);

  return {
    point, busy, locMsg, setLocMsg, applyPoint,
    list, listErr, zoneOk,
    types, typeId, typeBar, inType, serverCats, visibleCats, activeCat, shown,
    adItems, adTitle, plain,
  };
}
