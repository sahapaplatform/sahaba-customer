"use client";

// Place picker: governorate (required) plus optional district and area.
// Collapses into a bar once a governorate is chosen.
export default function PlacePicker({ collapsed, gov, dist, area, locs, govObj, distObj, areas, place, t, onGov, onDist, onArea, onExpand, onCollapse }) {
  if (collapsed && gov) {
    return (
      <div className="placebar">
        <span className="pin">📍</span>
        <span className="txt">{place}</span>
        <button className="btn sm ghost" onClick={onExpand}>{t("change")}</button>
      </div>
    );
  }
  return (
    <div className="card picker">
      <div className="field first">
        <label>{t("governorate")}</label>
        <select className="input" value={gov} onChange={(e) => onGov(e.target.value)}>
          <option value="">{t("pick_gov")}</option>
          {(locs || []).map((g) => <option key={g.id} value={g.id}>{g.name_ar}</option>)}
        </select>
      </div>
      {govObj && (
        <div className="grid2 picker-row">
          <div className="field">
            <label>{t("district")} <span className="mute">({t("optional")})</span></label>
            <select className="input" value={dist} onChange={(e) => onDist(e.target.value)}>
              <option value="">{t("pick_district")}</option>
              {(govObj.districts || []).map((d) => <option key={d.id} value={d.id}>{d.name_ar}</option>)}
            </select>
          </div>
          {distObj && (
            <div className="field">
              <label>{t("area")} <span className="mute">({t("optional")})</span></label>
              <select className="input" value={area} onChange={(e) => onArea(e.target.value)}>
                <option value="">{t("pick_area")}</option>
                {areas.map((a) => <option key={a.id} value={a.id}>{a.name_ar}</option>)}
              </select>
            </div>
          )}
        </div>
      )}
      {gov && <button className="btn sm dark done" onClick={onCollapse}>{t("done")}</button>}
    </div>
  );
}
