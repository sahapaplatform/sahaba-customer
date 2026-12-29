// كل نداء للـ API وشكل الرد اللي بيرجع منه. الصفحات والمكوّنات بتنادي من هنا بس،
// ومفيش fetch مباشر في أي مكوّن (tests/structure.test.mjs في المرحلة ٦ بيمنع ده).
import { req, keep } from "./http.js";
import { adsPickQuery } from "../lib/ads.js";

export const fcatsKey = (q) => "fcats:" + new URLSearchParams(q).toString();
export const getFoodCategories = (q) => req("/food-categories?" + new URLSearchParams(q).toString()).then((v) => keep(fcatsKey(q), v));
// التصنيفات الرئيسية (أنواع المتاجر) المفعّلة، بترتيب الأدمن
export const stypesKey = () => "stypes";
export const getStoreTypes = () => req("/store-types").then((v) => keep(stypesKey(), v));
// point (optional): the response then carries `delivery` = the final fee and distance for this customer
// المفتاح بيشيل النقطة: رد المنيو فيه `delivery` محسوب لنقطة العميل، فكاش من غير النقطة
// بيرجّع رسم توصيل لنقطة تانية (عيب ٢٩ ديسمبر ٢٠٢٦: الترويسة ٥٨ والسلة ٤٠).
export const menuKey = (slug, point) => "menu:" + slug + (point ? ":" + point.lat + "," + point.lng : "");
export const getMenu = (slug, point) => req("/menu/" + encodeURIComponent(slug) + (point ? "?lat=" + point.lat + "&lng=" + point.lng : "")).then((v) => keep(menuKey(slug, point), v));
export const restKey = (q) => "rest:" + new URLSearchParams(q).toString();
export const getRestaurants = (q) => req("/restaurants?" + new URLSearchParams(q).toString()).then((v) => keep(restKey(q), v));
// قسم الإعلانات: بلوك المتاجر المميزة. التصنيف إجبارى فى الـAPI، والمتاجر هى اللى العميل شايفها فعلاً.
// بيرجع { campaigns: [{ campaign_id, restaurant }] } مرتّب بالأقل ظهوراً. فاضى = مفيش إعلانات.
// المتاجر مبقتش تتبعت: السيرفر بياخد الحملات الشغالة مباشرة، فالمتجر الدافع بيظهر حتى لو بره
// أول ٢٠ متجر فى القايمة. بنبعت الموقع عشان السيرفر يحسب رسوم التوصيل لكل متجر فى البلوك.
// stores = ids المتاجر اللى الشاشة عرضتها: السيرفر بيحسب الظهور على المعروض بس.
export const getAdsPick = (category, point, limit = 4, stores) =>
  req("/ads/pick?" + new URLSearchParams(adsPickQuery(category, point, limit, stores)).toString());
// نقرة على متجر مميز: عدّاد بس. لو فشلت مبتأثرش على فتح المتجر.
export const adClick = (campaign_id) =>
  req("/ads/click", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ campaign_id }) }).catch(() => null);
// accept-then-process queue: the order is confirmed a moment after the number comes back.
// الصف مفتوح بالتوكن بس: الـAPI بيرجّع queue_token مع الـ202، وبنبعته في هيدر x-queue-token
// (مش في الـURL، لنفس سبب توكن الطلب تحت: العنوان بيتسجل في الهيستوري واللوجات).
// من غير توكن الطلب مابيتكسرش: النداء بيمشي زي الأول لو الرد مالوش queue_token.
export const getQueued = (id, queue_token) =>
  req("/queue/" + id, queue_token ? { headers: { "x-queue-token": queue_token } } : undefined);
// The order token is the key to one order: it goes in a header, never in the URL. A token in the URL
// ends up in the address bar, the browser history, the Referer and every access log; the API accepts
// it as x-order-token on every /orders/:id route (public.ts reads the header as well as ?token=, so
// old links keep working).
const oTok = (token, extra) => ({ ...(token ? { "x-order-token": token } : {}), ...extra });
export const getOrder = (id, token) => req("/orders/" + id, { headers: oTok(token) });
export const markReceived = (id, token) =>
  req("/orders/" + id + "/received", { method: "POST", headers: oTok(token, { "content-type": "application/json" }), body: "{}" });
export const quote = (body) =>
  req("/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
export const createOrder = (body, key) =>
  req("/orders", { method: "POST", headers: { "content-type": "application/json", "idempotency-key": key }, body: JSON.stringify(body) });
export const payOrder = (id, token, return_url) =>
  req("/orders/" + id + "/pay", { method: "POST", headers: oTok(token, { "content-type": "application/json" }), body: JSON.stringify({ return_url }) });
export const cancelOrder = (id, token) =>
  req("/orders/" + id + "/cancel", { method: "POST", headers: oTok(token, { "content-type": "application/json" }), body: "{}" });
export const switchMethod = (id, token, payment_method) =>
  req("/orders/" + id + "/method", { method: "POST", headers: oTok(token, { "content-type": "application/json" }), body: JSON.stringify({ payment_method }) });

// ---- إشعارات الطلب (Web Push) ----
// دالة Supabase مستقلة "push": بتسجل اشتراك المتصفح على طلب معين، والباك اند بيبعت
// الإشعار بنفسه لما حالة الطلب تتغير. الاشتراك محمي بتوكن الطلب نفسه.
export const PUSH_API = process.env.NEXT_PUBLIC_PUSH_API_BASE || "https://tarcvpgbkznnpsnyxuth.supabase.co/functions/v1/push";
async function reqPush(path, body) {
  let r;
  try {
    r = await fetch(PUSH_API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch (err) { const e = new Error("NETWORK"); e.code = "NETWORK"; e.network = true; throw e; }
  let j = null;
  try { j = await r.json(); } catch {}
  if (!r.ok) { const e = new Error((j && j.message) || "HTTP " + r.status); e.status = r.status; throw e; }
  return j;
}
export const pushSubscribe = (body) => reqPush("/subscribe", body);
export const pushUnsubscribe = (endpoint) => reqPush("/unsubscribe", { endpoint });
