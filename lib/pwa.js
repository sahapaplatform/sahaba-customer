// أدوات PWA البسيطة اللي مش محتاجة متصفح (عشان تتختبر في tests/pwa.test.mjs)
// مفتاح VAPID بيجي base64url، والمتصفح بياخده بايتات
export function b64urlToBytes(s) {
  const t = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = "=".repeat((4 - (t.length % 4)) % 4);
  const bin = typeof atob === "function" ? atob(t + pad) : Buffer.from(t + pad, "base64").toString("binary");
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// التطبيق مفتوح مثبت (مش في تاب المتصفح)؟
export function isStandalone(displayModeStandalone, iosStandalone) {
  return displayModeStandalone === true || iosStandalone === true;
}

// المتصفح بيدعم التثبيت إزاي: آيفون بيحتاج خطوات يدوية، أندرويد/ديسكتوب ليهم زرار في القائمة
export function installHint(ua) {
  const s = String(ua || "");
  if (/iPhone|iPad|iPod/i.test(s) || (/Macintosh/i.test(s) && /Mobile/i.test(s))) return "ios";
  if (/Android/i.test(s)) return "android";
  return "other";
}

// النسخة اللي في السيرفر اتغيرت عن النسخة اللي الصفحة اتحملت بيها؟
export function versionChanged(loaded, latest) {
  if (!loaded || !latest) return false;
  return String(loaded) !== String(latest);
}
