"use client";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLang } from "../core/lib/i18n";
import { adClick, fcatsKey, getAdsPick, getFoodCategories, getRestaurants, getStoreTypes, peek, restKey, stypesKey } from "../core/lib/api";
import { adBlockItems } from "../core/lib/ads";
import RestaurantCard from "../features/home/RestaurantCard";
import AdsRow from "../features/home/AdsRow";
import { dragScroll } from "../core/lib/dragscroll";
import { AllFace, CatItem, catName } from "../features/home/FoodCats";
import FoodCatsSheet from "../features/home/FoodCatsSheet";
import StoreTypes from "../features/home/StoreTypes";
import { activeTypes, catsInType, matchesType, pickType, showTypeBar } from "../core/lib/storetypes";
import PlaceLine from "../features/home/PlaceLine";
import PointSheet from "../components/PointSheet";
import MyOrdersButton from "../features/orders/MyOrdersButton";
import InstallButton from "../features/pwa/InstallButton";
import { getPoint, gpsPosition, pointQuery, samePoint, savePoint } from "../core/lib/point";
import { resumePath } from "../core/lib/nav";


// نفس القايمة؟ منع إعادة رسم كل الكروت كل ما الـ poll يرجع نفس البيانات
const sameList = (a, b) => {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
};

// بلوك المتاجر المميزة: مواضع معتمدة من أحمد ٣:٤٨ — [0, 6, 13]، وكل بلوك لحد ٢٠ متجر.
const AD_AT = [6, 13];    // بعد كام كارت عادى يبدأ البلوك التالى (١ = أول كارت)
const AD_BLOCK = 20;      // حجم البلوك: ٢٠ متجر (قرار أحمد ٣:٤٧)
const AD_MAX_BLOCKS = 3;  // سقف البلوكات: واحد فوق + اتنين بين الكروت = ٦٠ متجر أقصى

export default function Home() {
  const { t, lang, toggle } = useLang();
  // التطبيق المثبت بيتفتح على "/" كل مرة، فالعميل بيتحدف للرئيسية وهو في نص الطلب.
  // لو دي فتحة جديدة للتطبيق المثبت وفيه صفحة كان فيها، نرجّعه عليها على طول (قبل أي طلب موقع).
  useEffect(() => {
    const back = resumePath();
    if (back) { try { location.replace(back); } catch {} }
  }, []);
  // remember the scroll position of the list so coming back lands exactly where the customer left
  useEffect(() => {
    let tm = 0, last = -1;
    const save = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        const y = window.scrollY;
        if (y === last) return;
        last = y;
        try { sessionStorage.setItem("menue:homeY", String(y)); } catch {}
      }, 120);
    };
    window.addEventListener("scroll", save, { passive: true });
    return () => { window.removeEventListener("scroll", save); clearTimeout(tm); };
  }, []);
  const [point, setPoint] = useState(null);      // موقع العميل { lat, lng, src }
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(true);            // بنحدد الموقع (محفوظ أو GPS)
  const [sheetOpen, setSheetOpen] = useState(false);
  const [locMsg, setLocMsg] = useState(null);
  const [list, setList] = useState(null);
  const [listErr, setListErr] = useState("");
  // zone_covered من الـ API: false = العميل بره كل مناطق التغطية المفتوحة (مناطق التشغيل، ٧ ديسمبر ٢٠٢٦)
  const [zoneOk, setZoneOk] = useState(null);
  const [cat, setCat] = useState("");
  const [fcats, setFcats] = useState(null); // null لسه بيحمل، مصفوفة تمام، "err" لو التحميل فشل (القايمة بتظهر من غير دواير)
  const [sheetCats, setSheetCats] = useState(false);
  const [stypes, setStypes] = useState(null); // التصنيفات الرئيسية (أنواع المتاجر) من الأدمن
  const [stype, setStype] = useState("");     // التصنيف الرئيسي المختار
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
      else if (!saved) { setLocMsg({ ok: false, text: t("location_failed") }); setSheetOpen(true); }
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

  const restored = useRef(false);
  useEffect(() => {
    if (!list || restored.current) return;
    restored.current = true;
    try {
      const y = Number(sessionStorage.getItem("menue:homeY") || 0);
      if (y > 0) requestAnimationFrame(() => window.scrollTo(0, y));
    } catch {}
  }, [list]);

  // المسافة تحت آخر كارت: بتتحسب من الشريط العائم نفسه مش رقم ثابت. لو الشريط فاضي
  // (مفيش طلبات والتطبيق متثبت) يسيب 10px بس؛ لو فيه أزرار يسيب ارتفاعها + مكانها + 10px.
  useEffect(() => {
    const body = document.querySelector(".home-body");
    const fab = document.querySelector(".fab");
    if (!body || !fab) return;
    const apply = () => {
      const h = fab.getBoundingClientRect().height;
      body.style.paddingBottom = (h > 0 ? h + 16 + 10 : 10) + "px";
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(fab);
    const mo = new MutationObserver(apply);
    mo.observe(fab, { childList: true, subtree: true });
    return () => { ro.disconnect(); mo.disconnect(); };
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
    Promise.all(cats.map((c) => getAdsPick(c, point, perCat).catch(() => null)))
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

  return (
    <main className="app home">
      <div className="topbar"><div className="in">
        <div className="brand">
          <span className="logo-tile"><img src="/logo-tile.png" alt={t("brand")} width="46" height="46" /></span>
          <span className="brand-ttl">{t("home_short")}</span>
        </div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle} aria-label={t("lang")}>{t("lang")}</button>
      </div></div>

      <div className="pad home-body">
        <PlaceLine has={!!point} busy={busy} onOpen={() => { setLocMsg(null); setSheetOpen(true); }} t={t} />

        {err && <div className="err">{err}</div>}

        {point && (
          <>
            {typeBar && (
              <StoreTypes
                types={types}
                active={typeId}
                lang={lang}
                t={t}
                onPick={(id) => { setStype(id); setCat(""); }}
              />
            )}
            {/* أول بلوك مميز فوق التصنيفات (طلب أحمد) — البلوكات التانية بتفضل بعد ٦-٧ متاجر */}
            {adItems.length >= 1 && <AdsRow items={adItems.slice(0, AD_BLOCK)} t={t} lang={lang} onPick={adClick} title={adTitle} />}
            {serverCats && visibleCats.length > 0 && (
              <div className="fcats" ref={dragScroll}>
                {visibleCats.map((c) => (
                  <CatItem key={c.id} c={c} name={catName(c, lang)} on={activeCat === c.id} onPress={() => setCat(activeCat === c.id ? "" : c.id)} />
                ))}
                <button type="button" className="fcat" onClick={() => setSheetCats(true)}>
                  <AllFace />
                  <span className="fc-name">{t("view_all")}</span>
                </button>
              </div>
            )}
            {listErr && <div className="err">{listErr}</div>}
            {!list && !listErr && <div className="rc-skel" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="skel rc-skel-row" />)}</div>}
            {/* «مش بنوصّل منطقتك» بتظهر بس لما مفيش ولا متجر بيوصّل للنقطة دى (السطر اللى تحت).
                متجر بيوصّل بمندوبه هو مش محتاج منطقة المنصة، فلو مداه واصل العميل يشوف المتجر
                من غير ما نقوله إننا مش بنوصّل منطقته. */}
            {list && list.length === 0 && !listErr && <div className="note">{zoneOk === false ? t("out_of_zone") : t("no_restaurants")}</div>}
            <div className="rc-list anim" key={activeCat}>
              {plain.map((r, i) => (
                <Fragment key={r.id}>
                  <RestaurantCard r={r} t={t} lang={lang} />
                  {adItems.length >= 1 && AD_AT.indexOf(i + 1) >= 0 && AD_AT.indexOf(i + 1) <= AD_MAX_BLOCKS - 2 && i + 1 < plain.length && (
                    <AdsRow
                      items={adItems.slice((AD_AT.indexOf(i + 1) + 1) * AD_BLOCK, (AD_AT.indexOf(i + 1) + 2) * AD_BLOCK)}
                      t={t}
                      lang={lang}
                      onPick={adClick}
                      title={adTitle}
                      repeat
                    />
                  )}
                </Fragment>
              ))}
            </div>
          </>
        )}

        {!point && !busy && !err && <div className="note need-place">{t("need_place")}</div>}
      </div>

      <PointSheet
        open={sheetOpen} point={point} msg={locMsg} t={t}
        onApply={(p) => { applyPoint(p); setSheetOpen(false); setLocMsg(null); }}
        onClose={() => setSheetOpen(false)}
      />
      <FoodCatsSheet
        open={sheetCats} cats={visibleCats} lang={lang} t={t} picked={activeCat}
        onApply={(id) => { setCat(id || ""); setSheetCats(false); }}
        onClose={() => setSheetCats(false)}
      />

      {/* السلة بتاعت العميل: طلباته من أي مطعم، عائمة على الشاشة */}
      <div className="fab"><MyOrdersButton /><InstallButton /></div>
    </main>
  );
}
