"use client";
import { useEffect, useState } from "react";
import Sheet from "../../components/ui/Sheet";
import { CatItem, catName } from "./FoodCats";
import CloseIcon from "../../components/ui/CloseIcon";

// شيت كل التصنيفات: شبكة دواير، زرار إغلاق، "اختيار الكل" بيلغي التحديد، و"عرض النتائج" بيطبق.
export default function FoodCatsSheet({ open, cats, lang, t, picked, onApply, onClose }) {
  const [sel, setSel] = useState(picked || "");
  useEffect(() => { if (open) setSel(picked || ""); }, [open, picked]);
  if (!open) return null;
  // portal لجسم الصفحة: أنيميشن الدخول بتاع main.app بيحوّل الـ fixed positioning للصفحة بدل الشاشة
  return (
    <Sheet
      onClose={onClose}
      className="fc-sheet"
      title={t("cats_title")}
      headAlign="center"
      dialog
      modal
      label={t("cats_title")}
      portal
      right={
        <div className="row" style={{ gap: "var(--sp-2)" }}>
          <button type="button" className="btn ghost sm" onClick={() => setSel("")}>{t("select_all")}</button>
          <button type="button" className="iconbtn" onClick={onClose} aria-label={t("done")}><CloseIcon /></button>
        </div>
      }
      foot={<button type="button" className="btn primary" style={{ width: "100%" }} onClick={() => onApply(sel || null)}>{t("show_results")}</button>}
    >
      <div className="fc-grid">
        {cats.map((c) => (
          <CatItem key={c.id} c={c} name={catName(c, lang)} on={sel === c.id} onPress={() => setSel(sel === c.id ? "" : c.id)} />
        ))}
      </div>
    </Sheet>
  );
}
