// ذاكرة التنقل: آخر صفحة داخل الموقع، والتطبيق المثبت لما يفتح من الأول على "/".
// المتصفح العادي لما يعمل ريفريش بيفضل على نفس الصفحة، لكن التطبيق المثبت (PWA) بيتفتح على
// start_url = "/" كل مرة، فالعميل بيتحدف للرئيسية وهو في نص الطلب. هنا بنفتكر آخر صفحة
// ونرجّعه عليها لو الفتحة دي فتحة جديدة للتطبيق المثبت.
const LAST = "sahaba:lastPath";
const BOOT = "sahaba:booted";
const MAX_AGE = 2 * 60 * 60 * 1000; // ساعتين: بعد كده الفتحة الجديدة تبدأ من الرئيسية عادي

const ss = () => { try { return typeof sessionStorage === "undefined" ? null : sessionStorage; } catch { return null; } };

// بنحفظ المسار بالكويري بتاعه (من غير أي توكن: توكن الطلب مابيتحطش في الـURL أصلاً). الرئيسية وصفحة العودة مش بنحفظهم.
export const rememberPath = (path, s = ss(), now = Date.now()) => {
  if (!s || typeof path !== "string") return "";
  if (!path.startsWith("/") || path === "/" || path.startsWith("/return")) return "";
  try { s.setItem(LAST, JSON.stringify({ p: path, t: now })); } catch { return ""; }
  return path;
};

export const lastPath = (s = ss(), now = Date.now()) => {
  if (!s) return "";
  try {
    const v = JSON.parse(s.getItem(LAST) || "null");
    if (!v || typeof v.p !== "string" || !v.p.startsWith("/") || v.p === "/") return "";
    const age = now - Number(v.t);
    return age >= 0 && age < MAX_AGE ? v.p : "";
  } catch { return ""; }
};

// أول تحميل في الجلسة؟ الجلسة (sessionStorage) بتفضل مع الريفريش، وبتبدأ جديدة مع فتحة تطبيق جديدة.
export const freshLaunch = (s = ss()) => {
  if (!s) return false;
  try { const seen = s.getItem(BOOT); s.setItem(BOOT, "1"); return !seen; } catch { return false; }
};

export const standalone = (w = typeof window === "undefined" ? null : window) => {
  try { return !!w && (w.matchMedia("(display-mode: standalone)").matches || w.navigator.standalone === true); } catch { return false; }
};

// المسار اللي نرجّع العميل عليه، أو "" لو مفيش داعي (متصفح عادي، أو مش أول فتحة، أو مفيش صفحة محفوظة)
export const resumePath = (s = ss(), now = Date.now(), w = typeof window === "undefined" ? null : window) => {
  if (!standalone(w)) return "";
  if (!freshLaunch(s)) return "";
  return lastPath(s, now);
};
