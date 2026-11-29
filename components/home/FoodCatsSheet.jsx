"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Scrim from "../menu/Scrim";
import { CatItem, catName } from "./FoodCats";

// شيت كل التصنيفات: شبكة دواير، زرار إغلاق، "اختيار الكل" بيلغي التحديد، و"عرض النتائج" بيطبق.
export default function FoodCatsSheet({ open, cats, lang, t, picked, onApply, onClose }) {
  const [sel, setSel] = useState(picked || "");
  useEffect(() => { if (open) setSel(picked || ""); }, [open, picked]);
  if (!open) return null;
  // portal لجسم الصفحة: أنيميشن الدخول بتاع main.app بيحوّل الـ fixed positioning للصفحة بدل الشاشة
  const node = (
    <Scrim onClose={onClose}>
      <div className="sheet fc-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t("cats_title")}>
        <div className="grab" />
        <div className="head" style={{ alignItems: "center" }}>
          <h2>{t("cats_title")}</h2>
          <div className="row" style={{ gap: "var(--sp-2)" }}>
            <button type="button" className="btn ghost sm" onClick={() => setSel("")}>{t("select_all")}</button>
            <button type="button" className="iconbtn" onClick={onClose} aria-label={t("done")}>✕</button>
          </div>
        </div>
        <div className="body">
          <div className="fc-grid">
            {cats.map((c) => (
              <CatItem key={c.id} c={c} name={catName(c, lang)} on={sel === c.id} onPress={() => setSel(sel === c.id ? "" : c.id)} />
            ))}
          </div>
        </div>
        <div className="foot">
          <button type="button" className="btn primary" style={{ width: "100%" }} onClick={() => onApply(sel || null)}>{t("show_results")}</button>
        </div>
      </div>
    </Scrim>
  );
  return typeof document === "undefined" ? node : createPortal(node, document.body);
}
