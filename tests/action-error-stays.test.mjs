import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// رسالة رفض الدفع أو الإلغاء لازم تفضل على الشاشة: العميل ضغط زرار والسيرفر رد بالرفض،
// فمينفعش التحديث الدوري (load) يمسحها في نفس اللحظة. عشان كده خطأ الفعل في حالة لوحده
// (actErr) وبيتمسح بس لما العميل يبدأ فعل جديد — ومكانه جنب زرار الدفع نفسه، مش آخر الصفحة،
// عشان العميل يشوفه من غير سكرول.
const hook = readFileSync(new URL("../features/orders/useOrder.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/order/page.jsx", import.meta.url), "utf8");

const body = (name, endMarker) => {
  const start = hook.indexOf("const " + name + " = ");
  assert.ok(start > -1, "مفيش " + name + " في الـhook");
  const end = hook.indexOf(endMarker, start);
  assert.ok(end > start, "نهاية " + name + " مش واضحة");
  return hook.slice(start, end);
};

test("خطأ الفعل في حالة منفصلة عن خطأ القراءة، والصفحة بتشوفه الأول", () => {
  assert.match(hook, /const \[err, setErr\] = useState\(""\)/, "خطأ القراءة زي ما هو");
  assert.match(hook, /const \[actErr, setActErr\] = useState\(""\)/, "حالة لخطأ الفعل");
  assert.match(hook, /err: actErr \|\| err/, "الـhook بيرجّع خطأ الفعل قبل خطأ القراءة");
  assert.match(hook, /readErr: err/, "خطأ القراءة لوحده للجزء اللي تحت");
});

test("التحديث الدوري بيمسح خطأ القراءة بس، ومش بيمسح رسالة الفعل", () => {
  const load = body("load", "}, [id, token]);");
  assert.match(load, /setErr\(""\)/, "القراءة الناجحة بتنضف خطأ القراءة");
  assert.ok(!/setActErr/.test(load), "load مش بيلمس رسالة الفعل");
});

test("فشل الدفع بيسيب الرسالة ظاهرة بعد التحديث اللي بعده", () => {
  const retry = body("retry", "\n  };");
  assert.match(retry, /setBusy\(true\);\n    setActErr\(""\)/, "فعل جديد بينضف الرسالة القديمة");
  assert.match(retry, /catch \(e\) \{ setWalletWait\(false\); setActErr\(errText\(t, e, "err", lang\)\); await load\(\); \}/);
});

test("فشل الإلغاء بيسيب الرسالة ظاهرة بعد التحديث اللي بعده", () => {
  const cancelIt = body("cancelIt", "\n  };");
  assert.match(cancelIt, /setBusy\(true\);\n    setActErr\(""\)/);
  assert.match(cancelIt, /catch \(e\) \{ onAskCancel\(false\); setActErr\(errText\(t, e, "err", lang\)\); await load\(\); \}/);
});

test("تأكيد الاستلام كمان بيرفع رسالة الفعل", () => {
  const confirmReceived = body("confirmReceived", "\n  };");
  assert.match(confirmReceived, /setActErr\(errText\(t, e, "err", lang\)\)/);
});

test("رسالة الفعل بتترسم جنب زرار الدفع وزرار تأكيد الإلغاء", () => {
  const at = page.indexOf('{actErr && <div className="err"');
  assert.ok(at > -1, "الصفحة مش بتعرض رسالة الفعل");
  assert.ok(at < page.indexOf("onClick={retry}"), "رسالة الفعل لازم تيجي قبل زرار الدفع");
  assert.ok(page.split("{actErr &&").length - 1 >= 2, "رسالة الفعل كمان جنب تأكيد الإلغاء");
  assert.match(page, /role="alert">\{actErr\}<\/div>/, "الرسالة معلّمة كتنبيه للقارئ الصوتي");
});

test("آخر الصفحة بيعرض خطأ القراءة بس", () => {
  assert.match(page, /\{readErr && <div className="pad"><div className="err">\{readErr\}<\/div><\/div>\}/);
});
