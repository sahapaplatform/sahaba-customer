// مكان العميل من الـ GPS: بناخد الإحداثيات من المتصفح، بنحوّلها لأسماء (BigDataCloud، مجاني ومش محتاج مفتاح)
// وبنطابق الأسماء دي مع المحافظات اللي متسجلة في الأدمن.
// التحديد التلقائي بيحدد المحافظة بس، عشان كل مطاعم المحافظة تظهر للعميل؛
// الحي والمنطقة اختياريين وبيختارهم العميل بنفسه لو حب يضيّق النتيجة.
// أي خطوة تفشل (المتصفح رفض، مفيش نت، الاسم مش موجود عندنا) بترجع null والعميل يختار بنفسه.

const REVERSE = "https://api.bigdatacloud.net/data/reverse-geocode-client";

// توحيد الكتابة العربية عشان "الإسكندرية" و"الاسكندريه" و"اسكندرية" يتقارنوا صح
const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// كلمات بتتكرر في أسماء المناطق ومش بتفرق في المطابقة
const STOP = new Set(["محافظه", "محافظة", "حي", "قسم", "مركز", "مدينه", "مدينة", "شياخه", "شياخة"]);
const strip = (s) =>
  norm(s)
    .split(" ")
    .filter((w) => w && !STOP.has(w))
    .map((w) => (w.length > 3 && w.startsWith("ال") ? w.slice(2) : w))
    .join(" ");

const hit = (a, b) => {
  if (!a || !b || a.length < 3 || b.length < 3) return false;
  return a === b || a.includes(b) || b.includes(a);
};

// الأسماء اللي جاية من الـ reverse geocode (المحافظة، المدينة، الحي، المنطقة)
function candidates(geo) {
  if (!geo) return [];
  const list = [geo.locality, geo.city, geo.principalSubdivision];
  const info = geo.localityInfo || {};
  (info.informative || []).forEach((x) => list.push(x && x.name));
  (info.administrative || []).forEach((x) => list.push(x && x.name));
  return [...new Set(list.map(strip).filter(Boolean))];
}

const same = (cands, o) => cands.some((c) => hit(c, strip(o && o.name_ar)) || hit(c, strip(o && o.name_en)));

// بيرجع { gov } بأي محافظة اتطابقت، أو null لو مفيش.
// الخدمة المجانية بترجع اسم الحي في locality كتير، فلو الاسم ماطابقش محافظة بنشوف
// هو حي/منطقة تابعة لمحافظة إيه وناخد المحافظة دي.
export function matchPlace(governorates, geo) {
  const cands = candidates(geo);
  if (!cands.length) return null;
  const govs = governorates || [];
  const gov =
    govs.find((g) => same(cands, g)) ||
    govs.find((g) => (g.districts || []).some((d) => same(cands, d) || (d.areas || []).some((a) => same(cands, a))));
  return gov ? { gov: String(gov.id) } : null;
}

function position(timeout = 9000) {
  return new Promise((res) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => res(null),
      { enableHighAccuracy: false, timeout, maximumAge: 10 * 60 * 1000 }
    );
  });
}

// بيرجع { gov } أو null. مابيرميش أي إيرور أبداً.
export async function detectPlace(governorates) {
  const pos = await position();
  if (!pos) return null;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(
      REVERSE + "?localityLanguage=ar&latitude=" + pos.lat + "&longitude=" + pos.lon,
      { cache: "no-store", signal: ctl.signal }
    );
    clearTimeout(timer);
    if (!r.ok) return null;
    return matchPlace(governorates, await r.json());
  } catch {
    return null;
  }
}
