"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { currentPath, isRoot, rememberPath } from "../lib/nav";

// بيتذكر آخر صفحة جوّه الموقع (بالكويري بتاعها، زي توكن صفحة الطلب) عشان التطبيق المثبت
// لما يفتح من الأول على "/" يرجع العميل لنفس الصفحة اللي كان فيها بدل الرئيسية.
// lib/pwa-boot.js بيعمل نفس الحاجة قبل React (عشان مفيش رمشة للرئيسية) — ده الاحتياطي.
export default function NavMemory() {
  const path = usePathname();
  const first = useRef(true);
  useEffect(() => {
    const cur = currentPath();
    if (first.current) {
      first.current = false;
      // أول تحميل على الرئيسية ممكن يكون فتحة جديدة للتطبيق المثبت: مانلمسش الذاكرة هنا
      // عشان الرجوع لآخر صفحة يفضل شغال (لو السكربت اللي قبل React ما قدرش يعملها).
      if (isRoot(cur)) return;
    }
    try { rememberPath(cur); } catch {}
  }, [path]);
  return null;
}
