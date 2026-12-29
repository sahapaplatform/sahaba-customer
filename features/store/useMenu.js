"use client";
import { useCallback, useEffect, useState } from "react";
import { getMenu, menuKey, peek } from "../../core/lib/api";
import { getPoint, gpsPosition, savePoint } from "../../core/lib/point";

// صفحة المتجر: نقطة العميل (عشان التوصيل والمسافة) والمنيو الحي.
// المنيو بيتقرا من الكاش فورًا، وبيتحدّث لما الصفحة تفتح، ولما التاب يرجع، وكل ٢٠ ثانية
// وهو معروض — لأن الأدمن ممكن يغيّر سعر أو صنف أو يقفل المتجر في أي لحظة.
export default function useMenu({ slug, t }) {
  const [menu, setMenu] = useState(null);
  const [menuPoint, setMenuPoint] = useState(null);   // النقطة اللي المنيو الحالي اتحسب عليها
  const [point, setPointState] = useState(null);   // customer location (GPS or the pin he moved), shared with the checkout
  const [pointReady, setPointReady] = useState(false);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);   // إعادة محاولة يدوية (زرار «جرّب تاني»)

  // the customer's point: the saved one, else ask the browser once (the menu page can be opened by a direct link)
  useEffect(() => {
    let live = true;
    const saved = getPoint();
    if (saved) {
      setPointState(saved); setPointReady(true);
      // a GPS point can be days old (direct link): refresh it quietly. A pin the customer dragged is never touched.
      if (saved.src === "gps") gpsPosition().then((g) => { if (live && g) { const v = savePoint({ ...g, src: "gps" }); if (v) setPointState((cur) => (cur && Math.abs(cur.lat - v.lat) < 1e-4 && Math.abs(cur.lng - v.lng) < 1e-4 ? cur : v)); } });
      return () => { live = false; };
    }
    gpsPosition().then((g) => { if (!live) return; if (g) setPointState(savePoint({ ...g, src: "gps" })); setPointReady(true); });
    return () => { live = false; };
  }, []);
  const setPoint = useCallback((p) => { const v = savePoint(p); if (v) setPointState(v); }, []);

  // The menu is live: the admin can change a price, an item or the opening state at any moment, so it is
  // re-read when the page opens, the instant the tab comes back into view, and every few seconds on screen.
  useEffect(() => {
    if (!pointReady) return;
    let alive = true;
    let shown = false;
    const hit = peek(menuKey(slug, point), 5000);
    if (hit) { shown = true; setMenu(hit); setMenuPoint(point || null); }
    const load = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      getMenu(slug, point)
        .then((v) => { if (alive) { shown = true; setMenu(v); setMenuPoint(point || null); setError(""); } })
        .catch((e) => { if (alive && !shown) setError(e.status === 404 ? t("notfound") : t(e.code) !== e.code ? t(e.code) : t("err")); });
    };
    load();
    const iv = setInterval(load, 20000);
    const wake = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("pageshow", wake);
    return () => {
      alive = false;
      clearInterval(iv);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
      window.removeEventListener("pageshow", wake);
    };
  }, [slug, pointReady, point && point.lat, point && point.lng, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return { menu, point, menuPoint, pointReady, error, setPoint, reload };
}
