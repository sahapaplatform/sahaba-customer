import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { b64urlToBytes, isStandalone, installHint, versionChanged } from "../core/lib/pwa.js";

test("b64urlToBytes: VAPID key turns into the 65-byte P-256 point the browser wants", () => {
  const key = "BPVwT5bUKToIYzsj1e63k7zs-VO-h0oLC_qxjzM5fS6VIMr-eh8V9FQ3GNCs3n3CBiczWxjcOKb75fgi8wMftVw";
  const bytes = b64urlToBytes(key);
  assert.equal(bytes.length, 65);
  assert.equal(bytes[0], 4); // uncompressed point
});

test("b64urlToBytes: padding and both url-safe characters", () => {
  assert.deepEqual([...b64urlToBytes("")], []);
  assert.deepEqual([...b64urlToBytes("aGk")], [104, 105]); // "hi", no padding
  assert.deepEqual([...b64urlToBytes("-_8")], [251, 255]);
});

test("isStandalone: only a real installed window counts", () => {
  assert.equal(isStandalone(true, false), true);
  assert.equal(isStandalone(false, true), true);
  assert.equal(isStandalone(false, false), false);
  assert.equal(isStandalone(undefined, undefined), false);
});

test("installHint: iPhone, Android and everything else", () => {
  assert.equal(installHint("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"), "ios");
  assert.equal(installHint("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)"), "ios");
  assert.equal(installHint("Mozilla/5.0 (Linux; Android 14; Pixel 8)"), "android");
  assert.equal(installHint("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "other");
  assert.equal(installHint(""), "other");
});

test("versionChanged: a new deploy shows the update button, the same one never does", () => {
  assert.equal(versionChanged("54cfed6", "54cfed6"), false);
  assert.equal(versionChanged("54cfed6", "abc1234"), true);
  assert.equal(versionChanged("", "abc1234"), false); // first read only records the baseline
  assert.equal(versionChanged("abc1234", ""), false);
});

test("service worker: pushes show a notification and open the order on tap", () => {
  const sw = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
  assert.match(sw, /addEventListener\("push"/);
  assert.match(sw, /showNotification/);
  assert.match(sw, /addEventListener\("notificationclick"/);
  assert.match(sw, /openWindow/);
  assert.match(sw, /SKIP_WAITING/);
  assert.match(sw, /addEventListener\("fetch"/);
});

test("manifest: installable, Arabic, brand green, 192+512 icons", () => {
  const m = JSON.parse(readFileSync(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(m.dir, "rtl");
  assert.equal(m.lang, "ar");
  assert.equal(m.theme_color, "#0F6944");
  assert.equal(m.display, "standalone");
  assert.equal(m.start_url, "/");
  const sizes = m.icons.map((i) => i.sizes);
  assert.ok(sizes.includes("192x192") && sizes.includes("512x512"));
  assert.ok(m.icons.some((i) => i.purpose === "maskable"));
});

test("التثبيت: السكربت اللي في <head> بيمسك الدعوة قبل React ويسجّل العامل بدري", () => {
  const boot = readFileSync(new URL("../core/lib/pwa-boot.js", import.meta.url), "utf8");
  const src = boot.slice(boot.indexOf("`") + 1, boot.lastIndexOf("`"));
  assert.doesNotThrow(() => new Function(src), "السكربت نفسه سليم");
  assert.match(src, /addEventListener\('beforeinstallprompt'/);
  assert.match(src, /e\.preventDefault\(\)/);
  assert.match(src, /__pwa\.bip = e/);
  assert.match(src, /serviceWorker\.register\('\/sw\.js'\)/);
  assert.match(src, /appinstalled/);
  const layout = readFileSync(new URL("../app/layout.jsx", import.meta.url), "utf8");
  assert.match(layout, /PWA_BOOT/);
  assert.match(layout, /dangerouslySetInnerHTML=\{\{ __html: PWA_BOOT \}\}/);
});

test("التثبيت: البروفايدر بيقرا الدعوة اللي اتلمّت في <head>", () => {
  const prov = readFileSync(new URL("../features/pwa/PwaProvider.jsx", import.meta.url), "utf8");
  assert.match(prov, /window\.__pwa && window\.__pwa\.bip/);
  assert.match(prov, /addEventListener\("pwa:bip"/);
});

test("المانيفست: هوية ثابتة للتطبيق (id) عشان كروم يعرف إنه متثبت", () => {
  const m = JSON.parse(readFileSync(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(m.id, "/");
});

test("التثبيت: التطبيق المتثبت خلاص ما يوريش زرار تثبيت (getInstalledRelatedApps)", () => {
  const prov = readFileSync(new URL("../features/pwa/PwaProvider.jsx", import.meta.url), "utf8");
  assert.match(prov, /getInstalledRelatedApps/);
  assert.match(prov, /setInstalled\(true\)/);
  const m = JSON.parse(readFileSync(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(m.related_applications[0].platform, "webapp");
  assert.equal(m.prefer_related_applications, false);
});

// صف 807e: النقل من menue لـsahaba ميكتبش فوق قيمة أحدث موجودة في المساحة الجديدة.
import { runInNewContext } from "node:vm";
import { PWA_BOOT } from "../core/lib/pwa-boot.js";

function storage(seed) {
  const m = new Map(Object.entries(seed));
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    dump: () => Object.fromEntries(m),
  };
}

function runBoot(local, session = storage({})) {
  const win = {
    addEventListener() {},
    dispatchEvent() {},
    localStorage: local,
    sessionStorage: session,
  };
  const sandbox = {
    window: win,
    navigator: {},
    location: { protocol: "http:", hostname: "localhost" },
    Event: class {},
  };
  runInNewContext(PWA_BOOT, sandbox);
  return local.dump();
}

test("pwa-boot: نقل menue لا يكتب فوق قيمة أحدث في sahaba", () => {
  const out = runBoot(storage({ "menue:cart": "قديم", "sahaba:cart": "أحدث" }));
  assert.equal(out["sahaba:cart"], "أحدث");
  assert.equal(out["menue:cart"], undefined);
});

test("pwa-boot: المفتاح اللي لسه مش في sahaba بيتنقل زي ما هو", () => {
  const out = runBoot(storage({ "menue:cart": "سلة", "menue:order": "طلب" }));
  assert.equal(out["sahaba:cart"], "سلة");
  assert.equal(out["sahaba:order"], "طلب");
  assert.equal(out["menue:cart"], undefined);
});

test("pwa-boot: قيمة فاضية في sahaba مش بتتغطى", () => {
  const out = runBoot(storage({ "menue:cart": "قديم", "sahaba:cart": "" }));
  assert.equal(out["sahaba:cart"], "");
});
