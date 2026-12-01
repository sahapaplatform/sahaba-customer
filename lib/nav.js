// ذاكرة التنقل: آخر صفحة داخل الموقع، والتطبيق المثبت لما يفتح من الأول على "/".
// المتصفح العادي لما بيعمل ريفريش بيفضل على نفس الصفحة، لكن التطبيق المثبت (PWA) بيتفتح على
// start_url = "/" كل مرة، فالعميل بيتحدف للرئيسية وهو في نص الطلب.
//
// التخزين localStorage مش sessionStorage: المتصفح بيمسح sessionStorage لما التطبيق المثبت
// يتقفل خالص (يتشال من قايمة التطبيقات الأخيرة)، يعني الذاكرة كانت بتضيع بالظبط في الحالة
// اللي إحنا محتاجينها، وبتبقى موجودة بس لما التطبيق يفضل في الخلفية (وساعتها أصلاً بيفضل على
// نفس الصفحة). localStorage بيفضل موجود بعد القفل، وصلاحية ساعتين هي اللي بتمنع إنه يرجّع
// العميل لصفحة قديمة.
const LAST = "menue:lastPath";
const MAX_AGE = 2 * 60 * 60 * 1000; // ساعتين: بعد كده الفتحة الجديدة تبدأ من الرئيسية عادي

// نفس مفتاح التخزين ده مستخدم جوه lib/pwa-boot.js (سكربت بيشتغل قبل React)، فأي تغيير هنا لازم يتغير هناك كمان.
export const KEY = LAST;
export const MAX_AGE_MS = MAX_AGE;

const store = () => {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
};

export const currentPath = (w = typeof window === "undefined" ? null : window) => {
  try { return String(w.location.pathname || "/") + String(w.location.search || ""); } catch { return ""; }
};

// الرئيسية نفسها؟ (الكويري مش بتفرق، الهاش مش داخل في المسار أصلاً)
export const isRoot = (path) => {
  if (typeof path !== "string" || !path.startsWith("/")) return false;
  const q = path.indexOf("?");
  return (q < 0 ? path : path.slice(0, q)) === "/";
};

// بنحفظ المسار (بالكويري، عشان توكن صفحة الطلب يفضل معاها). صفحة العودة من الدفع مش بنحفظها،
// والرئيسية بنحفظها عادي: كده لو العميل رجع للرئيسية بنفسه، الفتحة الجديدة تبدأ من الرئيسية.
export const rememberPath = (path, s = store(), now = Date.now()) => {
  if (!s || typeof path !== "string") return "";
  if (!path.startsWith("/") || path.startsWith("/return")) return "";
  try { s.setItem(LAST, JSON.stringify({ p: path, t: now })); } catch { return ""; }
  return path;
};

export const lastPath = (s = store(), now = Date.now()) => {
  if (!s) return "";
  try {
    const v = JSON.parse(s.getItem(LAST) || "null");
    if (!v || typeof v.p !== "string" || !v.p.startsWith("/")) return "";
    const age = now - Number(v.t);
    return age >= 0 && age < MAX_AGE ? v.p : "";
  } catch { return ""; }
};

export const standalone = (w = typeof window === "undefined" ? null : window) => {
  try { return !!w && (w.matchMedia("(display-mode: standalone)").matches || w.navigator.standalone === true); } catch { return false; }
};

// المسار اللي نرجّع العميل عليه، أو "" لو مفيش داعي.
// الشرط: تطبيق مثبت، وإحنا واقفين على الرئيسية (يعني فتحة جديدة — الريفريش بيفضل على نفس
// الصفحة، واللينك أو الإشعار بيفتحوا صفحة معينة ومالهمش دعوة بالذاكرة)، والمحفوظ صفحة تانية
// حديثة. مش محتاجين نعرف "أول تحميل في الجلسة" ولا أي علامة تانية.
export const resumePath = (cur, s = store(), now = Date.now(), w = typeof window === "undefined" ? null : window) => {
  if (!standalone(w)) return "";
  if (!isRoot(cur)) return "";
  const p = lastPath(s, now);
  if (!p || p === cur || isRoot(p)) return "";
  return p;
};
