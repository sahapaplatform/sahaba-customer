/* عامل الخدمة (service worker) بتاع موقع العميل.
   - بيخلي الموقع قابل للتثبيت (مع المانيفست): زرار "ثبت التطبيق" محتاج العامل ده.
   - بيسرّع الفتح: صفحات من الشبكة الأول (والنسخة القديمة للطوارئ لو النت قطع)،
     وملفات Next المبنية (أسماؤها فيها hash وبتتغير مع كل نشر) من الكاش.
   - بيستقبل إشعارات حالة الطلب ويعرضها، والضغط عليها بيفتح صفحة الطلب.
   زرار "فيه تحديث" في الموقع هو اللي بيمسح الكاش ويعيد التحميل؛ العامل ده مش بياخد
   مكان نفسه لوحده (إلا أول تثبيت، لأن مفيش نسخة قديمة نحافظ عليها). */
const CACHE = "sahaba-v1";
const ASSETS = "/_next/static/";

self.addEventListener("install", () => {
  // أول تثبيت: مفيش نسخة قديمة شغالة، فخد المكان على طول
  if (!self.registration.active) self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  const d = event.data || {};
  if (d.type === "SKIP_WAITING") self.skipWaiting();
  if (d.type === "CLEAR_CACHES") event.waitUntil(caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))));
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return;

  // الصفحات: الشبكة الأول، والنسخة المحفوظة بس لو الشبكة مش موجودة
  if (req.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        // صفحات فيها كويري (زي /order?id=..&token=..) مش بتتحفظ: التوكن بيتغير ومش عايزينه في الكاش
        if (fresh && fresh.ok && !url.search) { const c = await caches.open(CACHE); c.put(req, fresh.clone()); }
        return fresh;
      } catch {
        const hit = await caches.match(req);
        if (hit) return hit;
        return new Response("<h1>مفيش اتصال بالنت</h1>", { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
      }
    })());
    return;
  }

  // ملفات البناء (hash في الاسم): الكاش الأول
  if (url.pathname.startsWith(ASSETS)) {
    event.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const fresh = await fetch(req);
      if (fresh && fresh.ok) { const c = await caches.open(CACHE); c.put(req, fresh.clone()); }
      return fresh;
    })());
  }
});

self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { body: event.data ? event.data.text() : "" }; }
  const title = d.title || "سحابة | Sahaba";
  event.waitUntil((async () => {
    await self.registration.showNotification(title, {
      body: d.body || "",
      icon: "/icon-192.png",
      badge: "/favicon-32.png",
      tag: d.tag || "order",
      renotify: true,
      requireInteraction: true, // يفضل على الشاشة لحد ما العميل يتصرف
      vibrate: [280, 120, 280, 120, 520],
      timestamp: Date.now(),
      dir: "rtl",
      lang: "ar",
      data: { url: d.url || "/" },
    });
    // بلّغ التابات المفتوحة، عشان صفحة الطلب تتحدث فورًا من غير ما تستنى الدورة
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { try { c.postMessage({ type: "ORDER_PUSH", url: d.url || "/" }); } catch { /* تاب مقفول */ } }
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      try {
        if (new URL(c.url).origin !== self.location.origin) continue;
        await c.focus();
        if ("navigate" in c) { await c.navigate(url); return; }
        return;
      } catch { /* جرب التاب اللي بعده */ }
    }
    await self.clients.openWindow(url);
  })());
});
