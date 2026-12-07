"use client";
// إشعارات الطلب في المتصفح (Web Push + VAPID). المجاني بالكامل: مفيش حساب ولا مفتاح
// مدفوع، وخدمة الإرسال بتاعة المتصفح نفسه. التسجيل بيتم مرة واحدة بعد ما العميل يوافق،
// والاشتراك بيتربط بالطلب عشان الإشعار يوصله هو بس.
import { pushSubscribe, pushUnsubscribe } from "./api";
import { b64urlToBytes } from "./pwa";

// المفتاح العام لـVAPID (مش سر: بيروح للمتصفح في كل اشتراك). متسجل هنا عشان البناء على
// Vercel يمشي من غير أي إعداد إضافي، وأي متغير بيئة بنفس الاسم بياخد الأولوية.
const FALLBACK_VAPID = "BPVwT5bUKToIYzsj1e63k7zs-VO-h0oLC_qxjzM5fS6VIMr-eh8V9FQ3GNCs3n3CBiczWxjcOKb75fgi8wMftVw";
export const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || FALLBACK_VAPID;

// حالة الإشعارات على الجهاز: unsupported | denied | granted | default
export function pushSupport() {
  if (typeof window === "undefined") return "unsupported";
  if (!VAPID_PUBLIC) return "unsupported";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

async function registration() {
  const r = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  return r;
}

async function existingSubscription(reg) {
  try { return await reg.pushManager.getSubscription(); } catch { return null; }
}

async function bind(orderId, token, sub) {
  const j = typeof sub.toJSON === "function" ? sub.toJSON() : sub;
  await pushSubscribe({ order_id: orderId, token, subscription: { endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth } } });
}

// طلب الإذن (بضغطة واحدة من العميل) + الاشتراك + ربطه بالطلب
export async function enableOrderPush(orderId, token) {
  const state = pushSupport();
  if (state === "unsupported") return { ok: false, reason: "unsupported" };
  let perm = state;
  if (perm !== "granted") {
    try { perm = await Notification.requestPermission(); } catch { perm = "default"; }
  }
  if (perm !== "granted") return { ok: false, reason: perm === "denied" ? "denied" : "dismissed" };
  try {
    const reg = await registration();
    let sub = await existingSubscription(reg);
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlToBytes(VAPID_PUBLIC) });
    await bind(orderId, token, sub);
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: "error" };
  }
}

// الإذن متفعّل خلاص: نربط الطلب الجديد بالاشتراك الموجود من غير أي سؤال
export async function refreshOrderPush(orderId, token) {
  if (pushSupport() !== "granted") return { ok: false, reason: "no-permission" };
  try {
    const reg = await registration();
    const sub = await existingSubscription(reg);
    if (!sub) return { ok: false, reason: "no-subscription" };
    await bind(orderId, token, sub);
    return { ok: true };
  } catch { return { ok: false, reason: "error" }; }
}

export async function disablePush() {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg && (await existingSubscription(reg));
    if (!sub) return { ok: true };
    const endpoint = sub.endpoint;
    try { await sub.unsubscribe(); } catch { /* مش مشكلة */ }
    try { await pushUnsubscribe(endpoint); } catch { /* السيرفر هينضفها لوحده */ }
    return { ok: true };
  } catch { return { ok: false }; }
}
