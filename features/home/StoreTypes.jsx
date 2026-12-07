"use client";
import { typeName } from "../../core/lib/storetypes";

// شريط التصنيف الرئيسي: مطاعم، ماركت، صيدلية، إلكترونيات، ملابس...
// بيظهر بس لما يبقى فيه أكتر من نوع مفعّل (showTypeBar في lib/storetypes.js).
// الدواير اللي تحته بتاعة النوع المختار بس.
export default function StoreTypes({ types, active, lang, t, onPick }) {
  if (!types || types.length < 2) return null;
  return (
    <div className="stypes" role="tablist" aria-label={t("store_types_title")}>
      {types.map((x) => {
        const name = typeName(x, lang);
        const on = active === x.id;
        return (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={on}
            className={"stype" + (on ? " on" : "")}
            onClick={() => onPick(x.id)}
          >
            {x.image_url ? <img src={x.image_url} alt={x.image_alt || ""} loading="lazy" /> : null}
            <span>{name}</span>
          </button>
        );
      })}
    </div>
  );
}
