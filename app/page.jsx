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
          setGov(String(g.id)); setDist(d ? String(d.id) : ""); setArea(a ? String(a.id) : "");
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
  const cats = useMemo(() => { const m = new Map(); (list || []).forEach((r) => catsOf(r).forEach((c) => { if (!m.has(c.k)) m.set(c.k, c.label); })); return [...m].map(([k, label]) => ({ k, label })); }, [list]);
  const activeCat = cats.some((c) => c.k === cat) ? cat : "";
  const shown = (list || []).filter((r) => !activeCat || catsOf(r).some((c) => c.k === activeCat));

  return (
    <main className="app" style={{ paddingBottom: 24 }}>
      <div className="topbar"><div className="in">
        <div className="brand"><div className="ava">M</div><div><div className="nm">Menue</div><div className="sub">{t("home_sub")}</div></div></div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle}>{t("lang")}</button>
      </div></div>

      <div className="pad" style={{ paddingTop: 18 }}>
        <h1 style={{ fontSize: 24 }}>{t("home_title")}</h1>
        <p className="mute" style={{ marginTop: 6, fontSize: 14 }}>{t("area_hint")}</p>

        <div className="card" style={{ marginTop: 14, padding: 14 }}>
          <div className="field" style={{ marginTop: 0 }}>
            <label>{t("governorate")}</label>
            <select className="input" value={gov} onChange={(e) => { setGov(e.target.value); setDist(""); setArea(""); }}>
              <option value="">{t("pick_gov")}</option>
              {(locs || []).map((g) => <option key={g.id} value={g.id}>{g.name_ar}</option>)}
            </select>
          </div>
          {govObj && (
            <div className="field">
              <label>{t("district")} <span className="mute">({t("optional")})</span></label>
              <select className="input" value={dist} onChange={(e) => { setDist(e.target.value); setArea(""); }}>
                <option value="">{t("pick_district")}</option>
                {(govObj.districts || []).map((d) => <option key={d.id} value={d.id}>{d.name_ar}</option>)}
              </select>
            </div>
          )}
          {distObj && (
            <div className="field" style={{ marginBottom: 0 }}>
              <label>{t("area")} <span className="mute">({t("optional")})</span></label>
              <select className="input" value={area} onChange={(e) => setArea(e.target.value)}>
                <option value="">{t("pick_area")}</option>
                {areas.map((a) => <option key={a.id} value={a.id}>{a.name_ar}</option>)}
              </select>
            </div>
          )}
        </div>

        {err && <div className="err" style={{ marginTop: 12 }}>{err}</div>}

        {gov && (
          <section className="section" style={{ paddingTop: 18 }}>
            <div className="sec-head"><h2>{t("nearby")}</h2><span className="cnt">{list ? shown.length : ""}</span></div>
            {place && <div className="mute" style={{ fontSize: 13, marginTop: -6, marginBottom: 8 }}>📍 {place}</div>}
            {!area && <div className="note" style={{ marginBottom: 10 }}>{t("fee_note")}</div>}
            {cats.length > 0 && (
              <div style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", paddingBottom: 10, marginBottom: 4 }}>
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
                  <div className="desc">{[r.district_name, r.area_name, r.address].filter(Boolean).join(" · ")}</div>
                  <div className="between" style={{ marginTop: 6, flexWrap: "wrap", gap: 6 }}>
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

        <div style={{ marginTop: 22 }}>
          {!showCode ? (
            <button className="btn ghost" style={{ padding: 10, fontSize: 14 }} onClick={() => setShowCode(true)}>{t("or_search")}</button>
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
