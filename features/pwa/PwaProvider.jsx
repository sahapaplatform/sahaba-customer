"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { isStandalone, installHint, versionChanged } from "../../core/lib/pwa";
import { useLang } from "../../core/lib/i18n";
import CloseIcon from "../../components/ui/CloseIcon";

// أساس الـPWA في الموقع كله: بيسجّل عامل الخدمة، بيلمّ دعوة تثبيت المتصفح
// (beforeinstallprompt)، وبيتابع نسخة الموقع عشان يطلّع زرار "فيه تحديث".
// الأزرار نفسها كومبوننتات منفصلة (InstallButton وUpdateBanner) بتقرا من هنا.
const Ctx = createContext({
  installable: false, installed: false, hint: "other", promptInstall: async () => "hint",
  updateReady: false, applyUpdate: () => {}, dismissUpdate: () => {},
});

export function PwaProvider({ children }) {
  // الدعوة ممكن تكون اتلمّت في <head> قبل ما React يشتغل (شوف lib/pwa-boot.js)
  const [installEvt, setInstallEvt] = useState(() => {
    try { return (typeof window !== "undefined" && window.__pwa && window.__pwa.bip) || null; } catch { return null; }
  });
  // أول رسمة بتعرف لو التطبيق مفتوح مثبت، عشان زرار التثبيت ما يلمحش عند المثبتين
  const [installed, setInstalled] = useState(() => {
    try { return isStandalone(window.matchMedia("(display-mode: standalone)").matches, window.navigator.standalone === true); } catch { return false; }
  });
  const [hint, setHint] = useState("other");
  const [updateReady, setUpdateReady] = useState(false);
  const reg = useRef(null);
  const loaded = useRef(""); // النسخة اللي الصفحة دي اتحملت بيها
  const seen = useRef(false);

  useEffect(() => {
    try {
      setInstalled(isStandalone(window.matchMedia("(display-mode: standalone)").matches, window.navigator.standalone === true));
      setHint(installHint(navigator.userAgent));
    } catch { /* متصفح قديم: نسيب الافتراضي */ }
  }, []);

  // تسجيل عامل الخدمة (في التطوير بس لأ، عشان ما يعطّلش التحديث السريع).
  // في الإنتاج السكربت اللي في <head> بيسجّله بدري؛ هنا بنمسك المرجع بس.
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js").then((r) => { reg.current = r; }).catch(() => {});
  }, []);

  // كروم أندرويد: لو التطبيق متثبت خلاص وانت فاتح الموقع في تاب، beforeinstallprompt مش بييجي
  // خالص — فالزرار يفضل يقول "ثبت التطبيق" من غير ما يعرف. بنسأل المتصفح عن التطبيقات
  // المرتبطة (related_applications في المانيفست) ونخفي الزرار لو التطبيق متثبت فعلًا.
  useEffect(() => {
    if (typeof navigator === "undefined" || typeof navigator.getInstalledRelatedApps !== "function") return;
    let stop = false;
    navigator.getInstalledRelatedApps().then((apps) => {
      if (stop) return;
      const mine = (apps || []).some((a) => a && (a.platform === "webapp" || a.id === "/" || (a.url && String(a.url).indexOf("sahabah") !== -1)));
      if (mine) { setInstalled(true); setInstallEvt(null); }
    }).catch(() => { /* مش مدعوم أو مرفوض: نسيب الحالة زي ما هي */ });
    return () => { stop = true; };
  }, []);

  // دعوة التثبيت من المتصفح: من غير preventDefault المتصفح بيطلع شريط بتاعه.
  // بنقراها من window.__pwa كمان، لأن الليستنر اللي في <head> بيمسكها قبل React.
  useEffect(() => {
    const fromBoot = () => {
      try { if (window.__pwa && window.__pwa.bip) setInstallEvt(window.__pwa.bip); } catch { /* مش مشكلة */ }
    };
    const onPrompt = (e) => { try { e.preventDefault(); } catch { /* مش مشكلة */ } setInstallEvt(e); };
    const onInstalled = () => { setInstalled(true); setInstallEvt(null); };
    fromBoot();
    window.addEventListener("pwa:bip", fromBoot);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("pwa:installed", onInstalled);
    return () => {
      window.removeEventListener("pwa:bip", fromBoot);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("pwa:installed", onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    const ev = installEvt;
    if (!ev || typeof ev.prompt !== "function") return "hint";
    try { ev.prompt(); } catch { return "hint"; }
    let outcome = "dismissed";
    try { const r = await ev.userChoice; if (r && r.outcome) outcome = r.outcome; } catch { /* المستخدم قفل */ }
    try { if (window.__pwa) window.__pwa.bip = null; } catch { /* مش مشكلة */ }
    setInstallEvt(null);
    if (outcome === "accepted") setInstalled(true);
    return outcome;
  }, [installEvt]);

  // متابعة النسخة: أول قراءة بتحفظ نسخة الصفحة، وأي قراءة بعدها لو مختلفة = فيه تحديث
  useEffect(() => {
    if (typeof window === "undefined") return;
    let stop = false;
    const check = async () => {
      if (stop || document.hidden) return;
      try {
        const r = await fetch("/version.json", { cache: "no-store" });
        if (!r.ok) return;
        const j = await r.json();
        const v = String((j && j.v) || "");
        if (!v) return;
        if (!seen.current) { seen.current = true; loaded.current = v; return; }
        if (versionChanged(loaded.current, v)) setUpdateReady(true);
      } catch { /* النت قطع: نجرب في اللفة اللي بعدها */ }
    };
    check();
    const iv = setInterval(check, 20 * 60 * 1000);
    const vis = () => { if (!document.hidden) check(); };
    document.addEventListener("visibilitychange", vis);
    return () => { stop = true; clearInterval(iv); document.removeEventListener("visibilitychange", vis); };
  }, []);

  // تطبيق التحديث: نفعّل العامل الجديد لو مستني، نمسح الكاش، وبعدها إعادة تحميل
  const applyUpdate = useCallback(async () => {
    try {
      const r = reg.current || (navigator.serviceWorker && navigator.serviceWorker.getRegistration ? await navigator.serviceWorker.getRegistration() : null);
      if (r) {
        try { await r.update(); } catch { /* مش مشكلة */ }
        if (r.waiting) {
          await new Promise((res) => {
            const t = setTimeout(res, 2500);
            try { navigator.serviceWorker.addEventListener("controllerchange", () => { clearTimeout(t); res(); }, { once: true }); } catch { clearTimeout(t); res(); }
            try { r.waiting.postMessage({ type: "SKIP_WAITING" }); } catch { clearTimeout(t); res(); }
          });
        }
      }
      try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: "CLEAR_CACHES" }); } catch { /* مش مشكلة */ }
      try { const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); } catch { /* مش مشكلة */ }
    } catch { /* نكمل بإعادة التحميل */ }
    try { location.reload(); } catch { /* مش مشكلة */ }
  }, []);

  const dismissUpdate = useCallback(() => setUpdateReady(false), []);

  return (
    <Ctx.Provider value={{ installable: !!installEvt, installed, hint, promptInstall, updateReady, applyUpdate, dismissUpdate }}>
      {children}
    </Ctx.Provider>
  );
}

export const usePwa = () => useContext(Ctx);

// شريط التحديث: بيظهر فوق الشاشة أول ما نسخة جديدة تتنشر
export function UpdateBanner() {
  const { updateReady, applyUpdate, dismissUpdate } = usePwa();
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  if (!updateReady) return null;
  return (
    <div className="pwa-up" role="status" data-testid="pwa-update">
      <div className="in">
        <span className="ic" aria-hidden="true">⬆️</span>
        <span className="t">{t("pwa_update")}</span>
        <button className="go" disabled={busy} onClick={async () => { setBusy(true); await applyUpdate(); }}>{busy ? t("pwa_updating") : t("pwa_update_btn")}</button>
        <button className="x" aria-label={t("close")} onClick={dismissUpdate}><CloseIcon /></button>
      </div>
    </div>
  );
}
