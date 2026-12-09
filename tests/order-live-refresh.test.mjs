import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// صفحة الطلب لازم تتحدث لوحدها حتى لو التاب مخفي أو النافذة مش في المقدمة:
// شكوى ٩ ديسمبر — الطلب #402 اتلغى من الاستقبال والساعة 07:30، وصفحة العميل فضلت
// على «تم استلام الطلب» و«آخر تحديث 07:28» وزر الإلغاء ظاهر لحد 07:36.
// السبب: `load` كان بيخرج فورًا لو `document.hidden`، فمفيش أي قراءة طالما التاب مخفي،
// و«آخر تحديث» (حالة `at`) بيوقف على آخر قراءة ناجحة.
const hook = readFileSync(new URL("../features/orders/useOrder.js", import.meta.url), "utf8");

const body = (name, endMarker) => {
  const start = hook.indexOf("const " + name + " = ");
  assert.ok(start > -1, "مفيش " + name + " في الـhook");
  const end = hook.indexOf(endMarker, start);
  assert.ok(end > start, "نهاية " + name + " مش واضحة");
  return hook.slice(start, end);
};

test("القراءة الأولى بتحصل حتى لو التاب مخفي", () => {
  const load = body("load", "}, [id, token]);");
  assert.match(load, /opts = \{\}/, "load بتاخد خيارات");
  assert.match(load, /if \(hidden && !opts\.force\) return/, "التخطي للدورة العادية بس");
  assert.match(hook, /load\(\{ force: true \}\);/, "أول تحميل بيفرض القراءة");
});

test("في دورة خلفية بطيئة بتقف لما الطلب يخلص", () => {
  assert.match(hook, /const bg = setInterval\(\(\) => \{ if \(!done\.current\) load\(\{ force: true \}\); \}, 60000\)/,
    "قراءة واحدة كل ٦٠ ثانية في الخلفية");
  assert.match(hook, /const done = useRef\(false\)/, "علامة إن الطلب خلص");
  const load = body("load", "}, [id, token]);");
  assert.match(load, /done\.current = isFinished\(d\.order\.status\)/, "العلامة بتتظبط من حالة الطلب");
  assert.match(hook, /clearInterval\(timer\.current\)/, "دورة الـ١٠ ثواني بتقف عند آخر حالة");
});

test("«آخر تحديث» بيتكتب بعد قراءة ناجحة، فمابيوقفش على رسمة قديمة", () => {
  const load = body("load", "}, [id, token]);");
  const setDataAt = load.indexOf("setData(d)");
  const setAtAt = load.indexOf("setAt(new Date()");
  assert.ok(setDataAt > -1 && setAtAt > -1, "setData و setAt الاتنين جوه load");
  assert.ok(setDataAt < setAtAt, "الوقت بيتكتب بعد ما البيانات توصل");
  assert.ok(load.indexOf("setErr(\"\")") < setAtAt, "والتوقيت مش بيتكتب مع خطأ");
});

test("الأفعال (إلغاء/استلام/دفع) بتقرا الجديد دايمًا", () => {
  assert.match(hook, /await cancelOrder\(id, token\);[\s\S]{0,120}await load\(\{ force: true \}\)/,
    "بعد الإلغاء قراءة مفروضة");
  assert.match(hook, /await markReceived\(id, token\);[\s\S]{0,120}await load\(\{ force: true \}\)/,
    "بعد الاستلام قراءة مفروضة");
});
