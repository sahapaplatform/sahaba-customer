import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { statusChanged, alertPattern, vibratePattern } from "../core/lib/alerts.js";

test("statusChanged: أول قراءة للطلب مش تغيير", () => {
  assert.equal(statusChanged(null, "new"), false);
  assert.equal(statusChanged(undefined, "new"), false);
  assert.equal(statusChanged("", "new"), false);
});

test("statusChanged: حالة جديدة = تنبيه، نفس الحالة = مفيش", () => {
  assert.equal(statusChanged("confirmed", "preparing"), true);
  assert.equal(statusChanged("preparing", "preparing"), false);
  assert.equal(statusChanged("new", "cancelled"), true);
});

test("alertPattern: تلات نغمات صاعدة مسموعة", () => {
  const p = alertPattern();
  assert.equal(p.length, 3);
  assert.ok(p[0].f < p[1].f && p[1].f < p[2].f);
  for (const t of p) {
    assert.ok(t.dur >= 0.1, "كل نغمة مش أقل من 0.1 ثانية");
    assert.ok(t.at >= 0, "وقت البداية مش سالب");
  }
});

test("vibratePattern: رجّة مش قصيرة", () => {
  const v = vibratePattern();
  assert.ok(v.length >= 3);
  assert.ok(v.reduce((a, b) => a + b, 0) >= 800);
});

test("service worker: الإشعار بيرنّ ويهزّ الجهاز ويفضل على الشاشة", () => {
  const sw = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
  assert.match(sw, /vibrate:\s*\[/);
  assert.match(sw, /requireInteraction:\s*true/);
  assert.match(sw, /renotify:\s*true/);
});

test("صفحة الطلب: صوت تنبيه عند تغيّر الحالة + فتح الصوت بأول لمسة", () => {
  // المرحلة ٥: قراءة الطلب والتحديث والبوش والصوت انتقلوا لـfeatures/orders/useOrder.js،
  // والاختبار بيقرا الصفحة والـhook مع بعض زي ما عملنا في تقسيم api و i18n.
  const page = ["../app/order/page.jsx", "../features/orders/useOrder.js"]
    .map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
  assert.match(page, /statusChanged\(prevStatus\.current, st\)/);
  assert.match(page, /playAlert\(\)/);
  assert.match(page, /unlockAlerts/);
});

test("كارت الإشعارات: \"مش دلوقتي\" بيسكت الطلب ده بس", () => {
  const card = readFileSync(new URL("../features/orders/OrderPushCard.jsx", import.meta.url), "utf8");
  assert.match(card, /const OFF = \(id\) => "sahaba:push:off:" \+ id/);
  assert.doesNotMatch(card, /store\.get\(OFF\)/);
});
