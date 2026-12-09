"use client";
// مزوّد اللغة والترجمة: بيقرا النصوص من ar.js و en.js، وبيحفظ اختيار اللغة على الجهاز،
// وبيضبط اتجاه الصفحة (rtl/ltr). t / money / num / useLang هي الواجهة اللي المكوّنات بتستخدمها.
import { createContext, useContext, useEffect, useState } from "react";
import { AR } from "./ar.js";
import { EN } from "./en.js";

const T = { ar: AR, en: EN };

const Ctx = createContext({ lang: "ar", t: (k) => k, toggle: () => {} });
export function LangProvider({ children }) {
  const [lang, setLang] = useState("ar");
  useEffect(() => { let l = null; try { l = localStorage.getItem("sahaba:lang"); } catch {} if (l === "en" || l === "ar") setLang(l); }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const toggle = () => { const n = lang === "ar" ? "en" : "ar"; try { localStorage.setItem("sahaba:lang", n); } catch {} setLang(n); };
  const t = (k) => (T[lang][k] !== undefined ? T[lang][k] : k);
  return <Ctx.Provider value={{ lang, t, toggle }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
export const num = (n) => Number(n || 0).toLocaleString("en", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const money = (n, t) => num(n) + " " + t("egp");
