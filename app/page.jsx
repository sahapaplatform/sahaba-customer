"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLang } from "../lib/i18n";
import { useRouter } from "next/navigation";
import { fcatsKey, getFoodCategories, getLocations, getRestaurants, peek, restKey, store } from "../lib/api";
import PlacePicker from "../components/home/PlacePicker";
import { catKey, splitCats } from "../lib/cats";
import RestaurantCard from "../components/home/RestaurantCard";
import { AllFace, CatItem, catName } from "../components/home/FoodCats";
import FoodCatsSheet from "../components/home/FoodCatsSheet";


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
// store types (restaurants, cafes, supermarkets...) are typed in the admin: only types that exist show up
const typeOf = (r) => { const l = String(r.store_type || "").replace(/\s+/g, " ").trim(); return l ? { k: catKey(l), label: l } : null; };

export default function Home() {
  const { t, lang, toggle } = useLang();
  const router = useRouter();
  // remember the scroll position of the list so coming back lands exactly where the customer left
  useEffect(() => {
    let tm = 0;
    const save = () => { clearTimeout(tm); tm = setTimeout(() => { try { sessionStorage.setItem("menue:homeY", String(window.scrollY)); } catch {} }, 80); };
    window.addEventListener("scroll", save, { passive: true });
    return () => { window.removeEventListener("scroll", save); clearTimeout(tm); };
  }, []);
  const [locs, setLocs] = useState(null);
  const [err, setErr] = useState("");
  const [gov, setGov] = useState("");
  const [dist, setDist] = useState("");
  const [area, setArea] = useState("");
  const [list, setList] = useState(null);
  const [listErr, setListErr] = useState("");
  const [s, setS] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [cat, setCat] = useState("");
  const [type, setType] = useState("");
  const [fcats, setFcats] = useState(null); // null لسه بيحمل، مصفوفة تمام، "err" يرجع للشيبس القديمة
  const [sheetOpen, setSheetOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // come back to the same place next time
  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(store.get("menue:place", "null")); } catch {}
    getLocations()
      .then((r) => {
        setLocs(r.governorates || []);
        // a saved district/area may have been deleted since: keep only what still exists
        const g = saved ? (r.governorates || []).find((x) => String(x.id) === String(saved.gov)) : null;
        if (g) {
          const d = (g.districts || []).find((x) => String(x.id) === String(saved.dist));
          const a = d ? (d.areas || []).find((x) => String(x.id) === String(saved.area)) : null;
          setGov(String(g.id)); setDist(d ? String(d.id) : ""); setArea(a ? String(a.id) : ""); setCollapsed(true);
        }
      })
      .catch((e) => setErr(t(e.code) !== e.code ? t(e.code) : t("err")));
  }, []);

  // governorates / districts / areas are edited in the admin too: re-read them when the tab comes back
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
  const distObj = useMemo(() => (govObj && govObj.districts ? govObj.districts : []).find((d) => String(d.id) === String(dist)), [govObj, dist]);
  const areas = (distObj && distObj.areas) || [];
  const areaObj = areas.find((a) => String(a.id) === String(area));
  const place = [govObj && govObj.name_ar, distObj && distObj.name_ar, areaObj && areaObj.name_ar].filter(Boolean).join(" · ");

  // The governorate alone is enough: district and area only narrow the same list.
  // The list is live: an admin edit (new store, new logo, open/closed) shows when the tab comes back
  // into view and within a few seconds while the page is on screen.
  useEffect(() => {
    if (!gov) { setList(null); setListErr(""); return; }
    let live = true;
    setListErr("");
    const q = { governorate_id: gov };
    if (dist) q.district_id = dist;
    if (area) q.area_id = area;
    const hit = peek(restKey(q), 5000);
    setList(hit ? hit.restaurants || [] : null);
    const load = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      getRestaurants(q)
        .then((r) => { if (live) { setList(r.restaurants || []); setListErr(""); } })
        .catch((e) => { if (live) { setList((l) => l || []); setListErr(t(e.code) !== e.code ? t(e.code) : t("err")); } });
    };
    load();
    try { store.set("menue:place", JSON.stringify({ gov, dist, area })); } catch {}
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
  }, [gov, dist, area]);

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

  const types = useMemo(() => { const m = new Map(); (list || []).forEach((r) => { const t0 = typeOf(r); if (t0 && !m.has(t0.k)) m.set(t0.k, t0.label); }); return [...m].map(([k, label]) => ({ k, label })); }, [list]);
  const activeType = types.some((x) => x.k === type) ? type : "";
  const inType = (list || []).filter((r) => !activeType || (typeOf(r) && typeOf(r).k === activeType));
  const cats = useMemo(() => { const m = new Map(); inType.forEach((r) => catsOf(r).forEach((c) => { if (!m.has(c.k)) m.set(c.k, c.label); })); return [...m].map(([k, label]) => ({ k, label })); }, [list, activeType]);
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

  return (
    <main className="app home" style={{ paddingBottom: "var(--sp-5)" }}>
      <div className="topbar"><div className="in">
        <div className="brand"><img className="logo" src="/logo-horizontal.png" alt={t("brand")} width="47" height="44" /><div className="sub">{t("home_sub")}</div></div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle}>{t("lang")}</button>
      </div></div>

      <div className="pad" style={{ paddingTop: "var(--sp-4)" }}>
        <h1 className="home-h1">{t("home_title")}</h1>
        <p className="mute home-sub">{t("area_hint")}</p>

        <PlacePicker
          collapsed={collapsed} gov={gov} dist={dist} area={area}
          locs={locs} govObj={govObj} distObj={distObj} areas={areas} place={place} t={t}
          onGov={(v) => { setGov(v); setDist(""); setArea(""); }}
          onDist={(v) => { setDist(v); setArea(""); }}
          onArea={setArea}
          onExpand={() => setCollapsed(false)}
          onCollapse={() => setCollapsed(true)}
        />

        {err && <div className="err" style={{ marginTop: "var(--sp-3)" }}>{err}</div>}

        {gov && (
          <section className="section list-sec" style={{ paddingTop: "var(--sp-4)" }}>
            <div className="list-head">
            <div className="sec-head"><h2>{t("nearby")}</h2><span className="cnt">{list ? shown.length : ""}</span></div>
            {place && !collapsed && <div className="mute" style={{ fontSize: "var(--fs-sm)", marginBottom: "var(--sp-2)" }}>📍 {place}</div>}
            {!area && <div className="note" style={{ marginBottom: "var(--sp-3)" }}>{t("fee_note")}</div>}
            {types.length > 0 && (
              <div className="typebar" role="tablist" ref={dragScroll}>
                <button role="tab" className={"ttab" + (!activeType ? " on" : "")} onClick={() => { setType(""); setCat(""); }}>{t("all")}</button>
                {types.map((x) => <button key={x.k} role="tab" className={"ttab" + (activeType === x.k ? " on" : "")} onClick={() => { setType(x.k); setCat(""); }}>{x.label}</button>)}
              </div>
            )}
            {serverCats && visibleCats.length > 0 && (
              <div className="fcats" ref={dragScroll}>
                {visibleCats.map((c) => (
                  <CatItem key={c.id} c={c} name={catName(c, lang)} on={activeCat === c.id} onPress={() => setCat(activeCat === c.id ? "" : c.id)} />
                ))}
                <button type="button" className="fcat" onClick={() => setSheetOpen(true)}>
                  <AllFace />
                  <span className="fc-name">{t("view_all")}</span>
                </button>
              </div>
            )}
            {!serverCats && cats.length > 0 && (
              <div className="chiprow" ref={dragScroll}>
                <button className={"chip" + (!activeCat ? " on" : "")} onClick={() => setCat("")}>{t("all")}</button>
                {cats.map((c) => <button key={c.k} className={"chip" + (activeCat === c.k ? " on" : "")} onClick={() => setCat(c.k)}>{c.label}</button>)}
              </div>
            )}
            {listErr && <div className="err">{listErr}</div>}
            {!list && !listErr && <div className="skel" style={{ height: 92, borderRadius: 18 }} />}
            {list && list.length === 0 && !listErr && <div className="note">{t("no_restaurants")}</div>}
            </div>
            <div className="rc-list anim" key={activeType + "|" + activeCat}>{shown.map((r) => <RestaurantCard key={r.id} r={r} t={t} lang={lang} />)}</div>
          </section>
        )}

        <div style={{ marginTop: "var(--sp-5)" }}>
          {!showCode ? (
            <button className="btn ghost" style={{ padding: "var(--sp-3)", fontSize: "var(--fs-sm)" }} onClick={() => setShowCode(true)}>{t("or_search")}</button>
          ) : (
            <div className="field" style={{ marginTop: 0 }}>
              <label>{t("open_orders")}</label>
              <div className="row">
                <input className="input" value={s} onChange={(e) => setS(e.target.value)} dir="ltr" placeholder="demo" onKeyDown={(e) => e.key === "Enter" && s.trim() && router.push("/" + s.trim())} />
                <button className="btn sm dark" onClick={() => s.trim() && router.push("/" + s.trim())}>{t("go")}</button>
              </div>
            </div>
          )}
        </div>
      </div>
      <FoodCatsSheet
        open={sheetOpen} cats={visibleCats} lang={lang} t={t} picked={activeCat}
        onApply={(id) => { setCat(id || ""); setSheetOpen(false); }}
        onClose={() => setSheetOpen(false)}
      />
    </main>
  );
}
