"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLang } from "../lib/i18n";
import { fcatsKey, getFoodCategories, getLocations, getRestaurants, peek, restKey, store } from "../lib/api";
import { catKey, splitCats } from "../lib/cats";
import RestaurantCard from "../components/home/RestaurantCard";
import { AllFace, CatItem, catName } from "../components/home/FoodCats";
import FoodCatsSheet from "../components/home/FoodCatsSheet";
import PlaceLine from "../components/home/PlaceLine";
import PlaceSheet from "../components/home/PlaceSheet";
import MyOrdersButton from "../components/MyOrdersButton";
import { detectPlace } from "../lib/geo";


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

// categories come from the restaurants themselves: only ones that exist, spelling merged
const catsOf = (r) => { const seen = new Set(); const out = []; splitCats(r.cuisine).forEach((x) => { const k = catKey(x); if (!seen.has(k)) { seen.add(k); out.push({ k, label: x }); } }); return out; };

// اسم المكان بالإنجليزي لو الأدمن كتبه إنجليزي فعلاً، وإلا العربي
const pname = (o, lang) => (o ? ((lang === "en" && o.name_en && !/[\u0600-\u06FF]/.test(o.name_en)) ? o.name_en : o.name_ar) : "");

// نفس القايمة؟ منع إعادة رسم كل الكروت كل ما الـ poll يرجع نفس البيانات
const sameList = (a, b) => {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
};

export default function Home() {
  const { t, lang, toggle } = useLang();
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
  const [locs, setLocs] = useState(null);
  const [err, setErr] = useState("");
  const [gov, setGov] = useState("");
  const [area, setArea] = useState("");
  const [busy, setBusy] = useState(true);       // بنحدد المكان (محفوظ أو GPS)
  const [sheetOpen, setSheetOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locMsg, setLocMsg] = useState(null);
  const [list, setList] = useState(null);
  const [listErr, setListErr] = useState("");
  const [cat, setCat] = useState("");
  const [fcats, setFcats] = useState(null); // null لسه بيحمل، مصفوفة تمام، "err" يرجع للشيبس القديمة
  const [sheetCats, setSheetCats] = useState(false);

  // src بيفرّق بين مكان جاي من الـ GPS (المحافظة بس) ومكان اختاره العميل بنفسه (بيتحفظ بكل تفاصيله)
  const applyPlace = useCallback((p) => {
    const next = { gov: p.gov || "", area: p.area || "", src: p.src === "manual" ? "manual" : "gps" };
    setGov(next.gov); setArea(next.area);
    try { store.set("menue:place", JSON.stringify(next)); } catch {}
  }, []);

  // أول تحميل: المحافظات، وبعدين المكان المحفوظ، ولو مفيش بنسأل المتصفح عن موقع العميل
  useEffect(() => {
    let live = true;
    let saved = null;
    try { saved = JSON.parse(store.get("menue:place", "null")); } catch {}
    // a saved place already tells us which restaurants to ask for: start that call now instead of after the locations answer
    if (saved && saved.gov) {
      const q0 = { governorate_id: String(saved.gov) };
      if (saved.src === "manual" && saved.area) q0.area_id = String(saved.area);
      getRestaurants(q0).catch(() => {});
      getFoodCategories(q0).catch(() => {});
    }
    getLocations()
      .then(async (r) => {
        if (!live) return;
        const govs = r.governorates || [];
        setLocs(govs);
        // مكان اختاره العميل بنفسه: بنرجّعه بكل تفاصيله (والمنطقة اللي اتشالت من الأدمن بتتشال)
        // ومكان جاي من التحديد التلقائي: المحافظة بس، لأن المنطقة اللي الخدمة المجانية بترجعها
        // ممكن تكون المنطقة اللي جنبه، وساعتها مطاعم المحافظة كلها كانت بتختفي من العميل
        const g = saved ? govs.find((x) => String(x.id) === String(saved.gov)) : null;
        if (g && saved.src === "manual") {
          const a = (g.areas || []).find((x) => String(x.id) === String(saved.area));
          setGov(String(g.id)); setArea(a ? String(a.id) : "");
          setBusy(false);
          return;
        }
        // مكان محفوظ من نسخة قديمة (مش مسجل المصدر) بيتعامل كتحديد تلقائي ويتحول لمحافظة بس
        if (g) {
          applyPlace({ gov: String(g.id) });
          setBusy(false);
          return;
        }
        // مفيش مكان محفوظ: نجرب موقع الجهاز ونحدد المحافظة بس، فكل مطاعمها تظهر
        // (الحي/المنطقة اختياريين، العميل بيضيّق بيهم من شيت المكان لو حب)
        const hit = await detectPlace(govs);
        if (!live) return;
        setBusy(false);
        if (hit && hit.gov) applyPlace({ gov: hit.gov });
        else { setLocMsg({ ok: false, text: t("location_failed") }); setSheetOpen(true); }
      })
      .catch((e) => { if (!live) return; setBusy(false); setErr(t(e.code) !== e.code ? t(e.code) : t("err")); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // governorates / areas are edited in the admin too: re-read them when the tab comes back
  useEffect(() => {
    const wake = () => {
      if (document.hidden || !locs) return;
      getLocations().then((r) => { if (r && r.governorates) setLocs(r.governorates); }).catch(() => {});
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("pageshow", wake);
    return () => {
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
      window.removeEventListener("pageshow", wake);
    };
  }, [locs]);

  const govObj = useMemo(() => (locs || []).find((g) => String(g.id) === String(gov)), [locs, gov]);
  const areas = useMemo(() => (govObj && govObj.areas) || [], [govObj]);
  const areaObj = areas.find((a) => String(a.id) === String(area));
  // السطر بيقرا زي ما العميل بيقول مكانه: المنطقة وبعدها المحافظة
  const place = [pname(areaObj, lang), pname(govObj, lang)].filter(Boolean).join(" · ");

  // The governorate alone is enough: the area only narrows the same list.
  // The list is live: an admin edit (new store, new logo, open/closed) shows when the tab comes back
  // into view and within a few seconds while the page is on screen.
  useEffect(() => {
    if (!gov) { setList(null); setListErr(""); return; }
    let live = true;
    setListErr("");
    const q = { governorate_id: gov };
    if (area) q.area_id = area;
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
    const iv = setInterval(load, 10000);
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
  }, [gov, area]);

  // تصنيفات الأكل من الأدمن للمحافظة/المنطقة المختارة
  useEffect(() => {
    if (!gov) { setFcats(null); return; }
    let live = true;
    const q = { governorate_id: gov };
    if (area) q.area_id = area;
    const hit = peek(fcatsKey(q), 30000);
    if (hit) setFcats(hit.categories || []);
    getFoodCategories(q)
      .then((r) => { if (live) setFcats(r.categories || []); })
      .catch(() => { if (live) setFcats((v) => (Array.isArray(v) ? v : "err")); });
    return () => { live = false; };
  }, [gov, area]);

  const restored = useRef(false);
  useEffect(() => {
    if (!list || restored.current) return;
    restored.current = true;
    try {
      const y = Number(sessionStorage.getItem("menue:homeY") || 0);
      if (y > 0) requestAnimationFrame(() => window.scrollTo(0, y));
    } catch {}
  }, [list]);

  const inType = list || [];
  const cats = useMemo(() => { const m = new Map(); inType.forEach((r) => catsOf(r).forEach((c) => { if (!m.has(c.k)) m.set(c.k, c.label); })); return [...m].map(([k, label]) => ({ k, label })); }, [list]);
  // التصنيفات الجديدة من الأدمن: اللي ليها مطاعم في القايمة الحالية بس بتظهر
  const serverCats = Array.isArray(fcats);
  const visibleCats = useMemo(() => {
    if (!serverCats) return [];
    const ids = new Set();
    inType.forEach((r) => (r.food_category_ids || []).forEach((id) => ids.add(id)));
    return fcats.filter((c) => ids.has(c.id));
  }, [fcats, inType, serverCats]);
  const activeCat = serverCats
    ? (visibleCats.some((c) => c.id === cat) ? cat : "")
    : (cats.some((c) => c.k === cat) ? cat : "");
  const shown = serverCats
    ? inType.filter((r) => !activeCat || (r.food_category_ids || []).includes(activeCat))
    : inType.filter((r) => !activeCat || catsOf(r).some((c) => c.k === activeCat));

  // زرار "استخدم موقعي" جوّه الشيت
  const locate = async () => {
    setLocating(true);
    setLocMsg(null);
    const hit = await detectPlace(locs || []);
    setLocating(false);
    if (hit && hit.gov) {
      applyPlace({ gov: hit.gov });
      setLocMsg({ ok: true, text: t("location_ok") });
      setSheetOpen(false);
    } else {
      setLocMsg({ ok: false, text: t("location_failed") });
    }
  };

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
        <PlaceLine place={place} busy={busy} onOpen={() => { setLocMsg(null); setSheetOpen(true); }} t={t} />

        {err && <div className="err">{err}</div>}

        {gov && (
          <>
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
            {fcats === "err" && cats.length > 0 && (
              <div className="chiprow" ref={dragScroll}>
                <button className={"chip" + (!activeCat ? " on" : "")} onClick={() => setCat("")}>{t("all")}</button>
                {cats.map((c) => <button key={c.k} className={"chip" + (activeCat === c.k ? " on" : "")} onClick={() => setCat(c.k)}>{c.label}</button>)}
              </div>
            )}
            {listErr && <div className="err">{listErr}</div>}
            {!list && !listErr && <div className="rc-skel" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="skel rc-skel-row" />)}</div>}
            {list && list.length === 0 && !listErr && <div className="note">{t("no_restaurants")}</div>}
            <div className="rc-list anim" key={activeCat}>{shown.map((r) => <RestaurantCard key={r.id} r={r} t={t} lang={lang} />)}</div>
          </>
        )}

        {!gov && !busy && !err && <div className="note need-place">{t("need_place")}</div>}
      </div>

      <PlaceSheet
        open={sheetOpen} locs={locs} gov={gov} area={area} lang={lang}
        onApply={(p) => { applyPlace({ ...p, src: "manual" }); setSheetOpen(false); setLocMsg(null); }}
        onClose={() => setSheetOpen(false)}
        onLocate={locate} locating={locating} locateMsg={locMsg} t={t}
      />
      <FoodCatsSheet
        open={sheetCats} cats={visibleCats} lang={lang} t={t} picked={activeCat}
        onApply={(id) => { setCat(id || ""); setSheetCats(false); }}
        onClose={() => setSheetCats(false)}
      />

      {/* السلة بتاعت العميل: طلباته من أي مطعم، عائمة على الشاشة */}
      <div className="fab"><MyOrdersButton /></div>
    </main>
  );
}
