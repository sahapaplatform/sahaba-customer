import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { orderSteps, stepIcon, FLOW } from "../core/lib/steps.js";

// عيب ١٠ ديسمبر ٢٠٢٦ (طلب #457، متجر #11): صفحة التتبع ورّت ✓ على «المكان أكد الطلب»
// والطلب لسه «جديد» في التحضير. السبب إن الخطوة اللي لسه مجاتش كانت بتعرض أيقونتها،
// وأيقونة «confirmed» نفسها ✅. القاعدة دلوقتي: ✓ للخطوة اللي عدت بس، والحالة بتتحدد
// من حالة الطلب الحقيقية بترتيب الخطوات، مش من أي وقت أو علامة تانية.
const states = (order) => orderSteps(order).map((s) => s.state);
const keys = (order) => orderSteps(order).map((s) => s.key);
const D = (status) => ({ status, order_type: "delivery" });
const P = (status) => ({ status, order_type: "pickup" });

test("طلب جديد: أول خطوة هي الحالية بس، ومفيش ولا خطوة مكتملة", () => {
  assert.deepEqual(keys(D("new")), FLOW);
  assert.deepEqual(states(D("new")), ["now", "pending", "pending", "pending", "pending", "pending"]);
  const confirmed = orderSteps(D("new")).find((s) => s.key === "confirmed");
  assert.equal(confirmed.state, "pending", "«المكان أكد الطلب» مش مكتملة قبل ما المكان يأكد");
});

test("مقبول في التحضير: خطوة واحدة مكتملة واللي بعدها حالية", () => {
  assert.deepEqual(states(D("confirmed")), ["done", "now", "pending", "pending", "pending", "pending"]);
});

test("قيد التحضير", () => {
  assert.deepEqual(states(D("preparing")), ["done", "done", "now", "pending", "pending", "pending"]);
});

test("جاهز", () => {
  assert.deepEqual(states(D("ready")), ["done", "done", "done", "now", "pending", "pending"]);
});

test("في الطريق", () => {
  assert.deepEqual(states(D("out_for_delivery")), ["done", "done", "done", "done", "now", "pending"]);
});

test("تم التسليم: اللي قبل التسليم كله مكتمل، والتسليم نفسه هو الخطوة الحالية", () => {
  assert.deepEqual(states(D("delivered")), ["done", "done", "done", "done", "done", "now"]);
});

test("ملغي: مفيش خطوات خالص", () => {
  assert.deepEqual(orderSteps(D("cancelled")), []);
});

test("طلب استلام: من غير خطوة «في الطريق»، والترتيب والحالات مظبوطين", () => {
  assert.deepEqual(keys(P("new")), ["new", "confirmed", "preparing", "ready", "delivered"]);
  assert.deepEqual(states(P("ready")), ["done", "done", "done", "now", "pending"]);
  assert.deepEqual(states(P("delivered")), ["done", "done", "done", "done", "now"]);
});

test("حالة مش من الخطوات: كلها لسه مجاتش، ومن غير حالة مفيش خطوات", () => {
  for (const bad of ["pending_payment", "unknown", "weird_status"]) {
    assert.deepEqual(states({ status: bad, order_type: "delivery" }), ["pending", "pending", "pending", "pending", "pending", "pending"]);
  }
  assert.deepEqual(orderSteps({ status: "", order_type: "delivery" }), []);
  assert.deepEqual(orderSteps(null), []);
});

test("قاعدة الترتيب: المكتمل دايمًا الأول، ومفيش مكتمل بعد خطوة لسه مجاتش، وحالية واحدة على الأكثر", () => {
  for (const status of [...FLOW, "cancelled", "weird"]) {
    for (const type of ["delivery", "pickup"]) {
      const st = states({ status, order_type: type });
      const firstPending = st.indexOf("pending");
      const firstNow = st.indexOf("now");
      if (firstPending > -1) assert.ok(!st.slice(firstPending).includes("done"), `${status}/${type}: مكتمل بعد خطوة لسه مجاتش`);
      if (firstNow > -1) assert.ok(!st.slice(firstNow + 1).includes("done"), `${status}/${type}: مكتمل بعد الخطوة الحالية`);
      assert.ok(st.filter((s) => s === "now").length <= 1, `${status}/${type}: أكتر من خطوة حالية`);
    }
  }
});

test("صفحة الطلب بترسم ✓ للخطوة اللي عدت بس، ومابتعرضش أيقونة لخطوة لسه مجاتش", () => {
  const page = readFileSync(new URL("../app/order/page.jsx", import.meta.url), "utf8");
  assert.match(page, /import \{ orderSteps, stepIcon \} from "\.\.\/\.\.\/core\/lib\/steps"/, "الصفحة بتاخد الخطوات من core/lib/steps");
  assert.doesNotMatch(page, /const FLOW =/, "مفيش ترتيب خطوات مكرر في الصفحة");
  assert.match(page, /<span className="dot">\{done \? "✓" : now \? stepIcon\(key\) : ""\}<\/span>/, "الخطوة اللي لسه مجاتش مابتعرضش أيقونة (ومنها ✅)");
  assert.match(page, /data-testid=\{"step-" \+ key\} data-state=\{state\}/, "كل خطوة بتعلن حالتها للفحص");
});

test("أيقونة الخطوة الحالية موجودة لكل خطوة في التتبع", () => {
  for (const s of FLOW) assert.ok(stepIcon(s), "مفيش أيقونة لـ" + s);
});
