"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { rememberPath } from "../core/lib/nav";

// بيتذكر آخر صفحة جوّه الموقع (بالكويري بتاعها، زي توكن صفحة الطلب) عشان التطبيق المثبت
// لما يفتح من الأول على "/" يرجع العميل لنفس الصفحة اللي كان فيها بدل الرئيسية.
export default function NavMemory() {
  const path = usePathname();
  useEffect(() => {
    try { rememberPath(location.pathname + location.search); } catch {}
  }, [path]);
  return null;
}
