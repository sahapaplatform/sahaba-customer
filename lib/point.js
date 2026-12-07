// نقطة العميل على الخريطة: المصدر الوحيد لمكانه. بتيجي من الـ GPS تلقائي، أو من الدبوس اللي العميل
// حرّكه بإيده (src = "pin" وبتفضل محفوظة لحد ما يغيّرها). مفيش مناطق ولا محافظات. المسافة والرسوم بتتحسب في الداتابيس.
import { store } from "./api.js";

const KEY = "sahaba:point";
// وسط الإسكندرية: نقطة البداية للخريطة لو مفيش GPS ولا مكان محفوظ
export const DEFAULT_CENTER = { lat: 31.2001, lng: 29.9187 };

const valid = (p) => p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;

export const getPoint = () => {
  try {
    const p = JSON.parse(store.get(KEY, "null"));
    return valid(p) ? { lat: Number(p.lat), lng: Number(p.lng), src: p.src === "pin" ? "pin" : "gps" } : null;
  } catch { return null; }
};
export const savePoint = (p) => {
  if (!valid(p)) return null;
  const v = { lat: Math.round(p.lat * 1e6) / 1e6, lng: Math.round(p.lng * 1e6) / 1e6, src: p.src === "pin" ? "pin" : "gps" };
  store.set(KEY, JSON.stringify(v));
  return v;
};
// نفس النقطة (بحدود ~10 متر)؟ بيمنع إعادة تحميل القايمة من غير داعي
export const samePoint = (a, b) => !!a && !!b && Math.abs(a.lat - b.lat) < 1e-4 && Math.abs(a.lng - b.lng) < 1e-4;
// بارامترات الـ API لنقطة العميل
export const pointQuery = (p) => ({ lat: String(p.lat), lng: String(p.lng) });

// موقع الجهاز من المتصفح. بيرجع { lat, lng } أو null (رفض الإذن، مفيش GPS، تايم أوت). مابيرميش إيرور.
export function gpsPosition(timeout = 9000) {
  return new Promise((res) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => res(null),
      { enableHighAccuracy: true, timeout, maximumAge: 60 * 1000 }
    );
  });
}
