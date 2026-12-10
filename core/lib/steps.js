// خطوات تتبع الطلب: مصدر واحد لترتيب الخطوات وحالة كل خطوة.
// القاعدة: الخطوة «مكتملة» (done) بس لما حالة الطلب تكون عدّتها فعلاً، والخطوة اللي
// الطلب واقف عندها هي الوحيدة «now»، والباقي «pending» مهما كانت رسمته.
// مفيش خطوة مكتملة قبل خطوة لسه مجاتش، ومفيش خطوة بتاخد علامة ✓ من رسمة الأيقونة.
export const FLOW = ["new", "confirmed", "preparing", "ready", "out_for_delivery", "delivered"];

// أيقونة الخطوة الحالية بس. الخطوة اللي لسه مجاتش مابتعرضش أيقونة خالص،
// عشان «✅» بتاعة «المكان أكد الطلب» ما تتقريش كإن الخطوة خلصت (عيب ١٠ ديسمبر).
const ICON = { new: "🧾", confirmed: "✅", preparing: "👨‍🍳", ready: "🔔", out_for_delivery: "🛵", delivered: "🎉" };

export function orderSteps(order) {
  const o = order || {};
  const status = String(o.status || "");
  // من غير حالة مفيش خطوات نرسمها
  if (!status) return [];
  // الطلب الملغي مالوش خطوات: الحالة نفسها وسبب الإلغاء بيظهروا فوق في الهيدر
  if (status === "cancelled") return [];
  // طلب الاستلام مبيعديش على «في الطريق إليك»
  const flow = o.order_type === "pickup" ? FLOW.filter((s) => s !== "out_for_delivery") : FLOW.slice();
  const idx = flow.indexOf(status); // -1 = حالة مش من الخطوات: كلها لسه مجاتش
  return flow.map((key, i) => ({ key, state: idx < 0 ? "pending" : i < idx ? "done" : i === idx ? "now" : "pending" }));
}

export function stepIcon(key) {
  return ICON[key] || "";
}
