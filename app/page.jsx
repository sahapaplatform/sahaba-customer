"use client";
import { useEffect, useMemo, useState } from "react";
import { useLang, money } from "../lib/i18n";
import { getLocations, getRestaurants, img, store } from "../lib/api";

export default function Home() {
  const { t, toggle } = useLang();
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

  const govObj = useMemo(() => (locs || []).find((g) => String(g.id) === String(gov)), [locs, gov]);
  const distObj = useMemo(() => (govObj && govObj.districts ? govObj.districts : []).find((d) => String(d.id) === String(dist)), [govObj, dist]);
  const areas = (distObj && distObj.areas) || [];
  const areaObj = areas.find((a) => String(a.id) === String(area));
  const place = [govObj && govObj.name_ar, distObj && distObj.name_ar, areaObj && areaObj.name_ar].filter(Boolean).join(" · ");

  // The governorate alone is enough: district and area only narrow the same list.
  useEffect(() => {
    if (!gov) { setList(null); setListErr(""); return; }
    let live = true;
    setListErr("");
    setList(null);
    const q = { governorate_id: gov };
    if (dist) q.district_id = dist;
    if (area) q.area_id = area;
    getRestaurants(q)
      .then((r) => { if (live) setList(r.restaurants || []); })
      .catch((e) => { if (live) { setList([]); setListErr(t(e.code) !== e.code ? t(e.code) : t("err")); } });
    try { store.set("menue:place", JSON.stringify({ gov, dist, area })); } catch {}
    return () => { live = false; };
  }, [gov, dist, area]);

  // categories come from the restaurants themselves: only ones that exist, spelling merged
  const catKey = (x) => x.normalize("NFKC").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/\s+/g, " ").trim().toLowerCase();
  const catsOf = (r) => { const seen = new Set(); const out = []; String(r.cuisine || "").split(/[,،;؛]/).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean).forEach((x) => { const k = catKey(x); if (!seen.has(k)) { seen.add(k); out.push({ k, label: x }); } }); return out; };
  // store types (restaurants, cafes, supermarkets...) are typed in the admin: only types that exist show up
  const typeOf = (r) => { const l = String(r.store_type || "").replace(/\s+/g, " ").trim(); return l ? { k: catKey(l), label: l } : null; };
  const types = useMemo(() => { const m = new Map(); (list || []).forEach((r) => { const t0 = typeOf(r); if (t0 && !m.has(t0.k)) m.set(t0.k, t0.label); }); return [...m].map(([k, label]) => ({ k, label })); }, [list]);
  const activeType = types.some((x) => x.k === type) ? type : "";
  const inType = (list || []).filter((r) => !activeType || (typeOf(r) && typeOf(r).k === activeType));
  const cats = useMemo(() => { const m = new Map(); inType.forEach((r) => catsOf(r).forEach((c) => { if (!m.has(c.k)) m.set(c.k, c.label); })); return [...m].map(([k, label]) => ({ k, label })); }, [list, activeType]);
  const activeCat = cats.some((c) => c.k === cat) ? cat : "";
  const shown = inType.filter((r) => !activeCat || catsOf(r).some((c) => c.k === activeCat));

  return (
    <main className="app" style={{ paddingBottom: "var(--sp-5)" }}>
      <div className="topbar"><div className="in">
        <div className="brand"><div className="ava">{t("brand_letter")}</div><div><div className="nm">{t("brand")}</div><div className="sub">{t("home_sub")}</div></div></div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle}>{t("lang")}</button>
      </div></div>

      <div className="pad" style={{ paddingTop: "var(--sp-4)" }}>
        <h1 className="home-h1">{t("home_title")}</h1>
        <p className="mute home-sub">{t("area_hint")}</p>

        {collapsed && gov ? (
          <div className="placebar">
            <span className="pin">📍</span>
            <span className="txt">{place}</span>
            <button className="btn sm ghost" onClick={() => setCollapsed(false)}>{t("change")}</button>
          </div>
        ) : (
        <div className="card picker">
          <div className="field first">
            <label>{t("governorate")}</label>
            <select className="input" value={gov} onChange={(e) => { setGov(e.target.value); setDist(""); setArea(""); }}>
              <option value="">{t("pick_gov")}</option>
              {(locs || []).map((g) => <option key={g.id} value={g.id}>{g.name_ar}</option>)}
            </select>
          </div>
          {govObj && (
            <div className="grid2 picker-row">
              <div className="field">
                <label>{t("district")} <span className="mute">({t("optional")})</span></label>
                <select className="input" value={dist} onChange={(e) => { setDist(e.target.value); setArea(""); }}>
                  <option value="">{t("pick_district")}</option>
                  {(govObj.districts || []).map((d) => <option key={d.id} value={d.id}>{d.name_ar}</option>)}
                </select>
              </div>
              {distObj && (
                <div className="field">
                  <label>{t("area")} <span className="mute">({t("optional")})</span></label>
                  <select className="input" value={area} onChange={(e) => setArea(e.target.value)}>
                    <option value="">{t("pick_area")}</option>
                    {areas.map((a) => <option key={a.id} value={a.id}>{a.name_ar}</option>)}
                  </select>
                </div>
              )}
            </div>
          )}
          {gov && <button className="btn sm dark done" onClick={() => setCollapsed(true)}>{t("done")}</button>}
        </div>
        )}

        {err && <div className="err" style={{ marginTop: "var(--sp-3)" }}>{err}</div>}

        {gov && (
          <section className="section" style={{ paddingTop: "var(--sp-4)" }}>
            <div className="sec-head"><h2>{t("nearby")}</h2><span className="cnt">{list ? shown.length : ""}</span></div>
            {place && !collapsed && <div className="mute" style={{ fontSize: "var(--fs-sm)", marginBottom: "var(--sp-2)" }}>📍 {place}</div>}
            {!area && <div className="note" style={{ marginBottom: "var(--sp-3)" }}>{t("fee_note")}</div>}
            {types.length > 0 && (
              <div className="typebar" role="tablist">
                <button role="tab" className={"ttab" + (!activeType ? " on" : "")} onClick={() => { setType(""); setCat(""); }}>{t("all")}</button>
                {types.map((x) => <button key={x.k} role="tab" className={"ttab" + (activeType === x.k ? " on" : "")} onClick={() => { setType(x.k); setCat(""); }}>{x.label}</button>)}
              </div>
            )}
            {cats.length > 0 && (
              <div className="chiprow">
                <button className={"chip" + (!activeCat ? " on" : "")} onClick={() => setCat("")}>{t("all")}</button>
                {cats.map((c) => <button key={c.k} className={"chip" + (activeCat === c.k ? " on" : "")} onClick={() => setCat(c.k)}>{c.label}</button>)}
              </div>
            )}
            {listErr && <div className="err">{listErr}</div>}
            {!list && !listErr && <div className="skel" style={{ height: 92, borderRadius: 18 }} />}
            {list && list.length === 0 && !listErr && <div className="note">{t("no_restaurants")}</div>}
            {shown.map((r) => (
              <article key={r.id} className="item" style={{ cursor: "pointer" }} onClick={() => (location.href = "/" + r.slug)}>
                <div className="body">
                  <h3>{r.name}</h3>
                  {(r.store_type || r.cuisine) && <div className="kind">{[r.store_type, r.cuisine].filter(Boolean).join(" · ")}</div>}
                  <div className="desc">{[r.district_name, r.area_name, r.address].filter(Boolean).join(" · ")}</div>
                  <div className="between" style={{ marginTop: "var(--sp-2)", flexWrap: "wrap", gap: "var(--sp-2)" }}>
                    <div className="price" style={{ whiteSpace: "nowrap" }}>
                      {r.delivery_fee != null ? `${t("delivery")} ${money(r.delivery_fee, t)}`
                        : r.delivery_fee_from != null ? `${t("delivery_from")} ${money(r.delivery_fee_from, t)}`
                        : ""}
                    </div>
                    <span className={"tag " + (r.is_open_for_orders ? "ok" : "bad")}>{r.is_open_for_orders ? t("open_now") : t("closed_now")}</span>
                  </div>
                </div>
                {r.logo_url ? <img className="thumb" src={img(r.logo_url, 300)} alt="" loading="lazy" />
                  : <div className="thumb ph">🍽️</div>}
              </article>
            ))}
          </section>
        )}

        <div style={{ marginTop: "var(--sp-5)" }}>
          {!showCode ? (
            <button className="btn ghost" style={{ padding: "var(--sp-3)", fontSize: "var(--fs-sm)" }} onClick={() => setShowCode(true)}>{t("or_search")}</button>
          ) : (
            <div className="field" style={{ marginTop: 0 }}>
              <label>{t("open_orders")}</label>
              <div className="row">
                <input className="input" value={s} onChange={(e) => setS(e.target.value)} dir="ltr" placeholder="demo" onKeyDown={(e) => e.key === "Enter" && s.trim() && (location.href = "/" + s.trim())} />
                <button className="btn sm dark" onClick={() => s.trim() && (location.href = "/" + s.trim())}>{t("go")}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
