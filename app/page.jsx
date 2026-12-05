"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLang } from "../lib/i18n";
import { fcatsKey, getFoodCategories, getRestaurants, getStoreTypes, peek, restKey, stypesKey } from "../lib/api";
import RestaurantCard from "../components/home/RestaurantCard";
import { AllFace, CatItem, catName } from "../components/home/FoodCats";
import FoodCatsSheet from "../components/home/FoodCatsSheet";
import StoreTypes from "../components/home/StoreTypes";
import { activeTypes, catsInType, matchesType, pickType, showTypeBar } from "../lib/storetypes";
import PlaceLine from "../components/home/PlaceLine";
import PointSheet from "../components/home/PointSheet";
import MyOrdersButton from "../components/MyOrdersButton";
import InstallButton from "../components/pwa/InstallButton";
import { getPoint, gpsPosition, pointQuery, samePoint, savePoint } from "../lib/point";
import { resumePath } from "../lib/nav";


// desktop: click-drag to scroll a chips/tabs row (touch and wheel/trackpad scroll natively, shift+wheel too)
const dragScroll = (el) => {
  if (!el || el.__ds) return;
  el.__ds = true;
  let down = false, moved = false, x0 = 0, s0 = 0;
  el.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button !== 0) return; down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft; });
  window.addEventListener("pointermove", (e) => { if (!down) return; const d = e.clientX - x0; if (Math.abs(d) > 4) { moved = true; el.classList.add("dragging"); } if (moved) el.scrollLeft = s0 - d; });
  window.addEventListener("pointerup", () => { if (!down) return; down = false; setTimeout(() => el.classList.remove("dragging"), 0); });
  el.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  // plain vertical wheel over an overflowing row scrolls it sideways
  el.addEventListener("wheel", (e) => { if (el.scrollWidth <= el.clientWidth || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; el.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
};

// نفس القايمة؟ منع إعادة رسم كل الكروت كل ما الـ poll يرجع نفس البيانات
const sameList = (a, b) => {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
};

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
  const [cat, setCat] = useState("");
  const [fcats, setFcats] = useState(null); // null لسه بيحمل، مصفوفة تمام، "err" لو التحميل فشل (القايمة بتظهر من غير دواير)
  const [sheetCats, setSheetCats] = useState(false);
  const [stypes, setStypes] = useState(null); // التصنيفات الرئيسية (أنواع المتاجر) من الأدمن
  const [stype, setStype] = useState("");     // التصنيف الرئيسي المختار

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
    const load = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      getRestaurants(q)
        .then((r) => {
          if (!live) return;
          const next = r.restaurants || [];
          setList((cur) => (sameList(cur, next) ? cur : next));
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
  const shown = serverCats
    ? inType.filter((r) => !activeCat || (r.food_category_ids || []).includes(activeCat))
    : inType;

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
            {list && list.length === 0 && !listErr && <div className="note">{t("no_restaurants")}</div>}
            <div className="rc-list anim" key={activeCat}>{shown.map((r) => <RestaurantCard key={r.id} r={r} t={t} lang={lang} />)}</div>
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
