"use client";
import { useEffect } from "react";

// السحب للتحديث (pull-to-refresh) في كروم بيتقفل لو الصفحة عليها overscroll-behavior-y:none.
// إحنا محتاجين نقفله وقت ما شيت (سلة/إتمام/تفاصيل) مفتوح بس — عشان سحبة بالغلط ما تعملش
// ريفريش وتضيع الطلب — وأي وقت تاني نسيبها شغالة زي أي موقع.
export const SHEET_LOCK_CLASS = "sheet-open";

// عدّاد على مستوى الموديول: لو أكتر من شيت اتفتحوا ورا بعض، الكلاس يتشال بس لما آخر واحد يقفل
let locks = 0;

export function useSheetLock(active = true) {
  useEffect(() => {
    if (typeof document === "undefined" || !active) return;
    const el = document.documentElement;
    locks += 1;
    el.classList.add(SHEET_LOCK_CLASS);
    return () => {
      locks = Math.max(0, locks - 1);
      if (locks === 0) el.classList.remove(SHEET_LOCK_CLASS);
    };
  }, [active]);
}
