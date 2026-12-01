import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { PWA_BOOT } from "../lib/pwa-boot.js";

// بنشغّل نفس السكربت اللي بيتحط في <head> (مش نسخة منه) في بيئة مزيفة، عشان نتأكد إن قرار
// الرجوع لآخر صفحة شغال على التطبيق المثبت: ده الكود اللي بيشتغل على موبايل العميل فعلًا.
const boot = ({ mode = "standalone", path = "/", stored = null, ageMs = 0, now = 1_000_000_000 }) => {
  const mem = new Map();
  if (stored) mem.set("menue:lastPath", JSON.stringify({ p: stored, t: now - ageMs }));
  const calls = { replaced: [] };
  const listeners = {};
  const [p, q] = String(path).split("?");
  const ctx = {
    location: { pathname: p, search: q ? "?" + q : "", hostname: "sahabah.vercel.app", protocol: "https:", replace: (u) => calls.replaced.push(u) },
    localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) },
    navigator: { standalone: mode === "ios" },
    document: { hidden: false, addEventListener: () => {} },
    matchMedia: () => ({ matches: mode === "standalone" }),
    addEventListener: (n, f) => { listeners[n] = f; },
    dispatchEvent: () => {},
    Event: class {},
  };
  ctx.window = ctx;
  ctx.Date = Object.create(Date);
  ctx.Date.now = () => now;
  vm.runInNewContext(PWA_BOOT, ctx);
  return { calls, mem, listeners };
};

const saved = (mem) => {
  const raw = mem.get("menue:lastPath");
  return raw ? JSON.parse(raw).p : null;
};

test("installed app opening on the home page jumps back to the last page, token included", () => {
  const { calls, mem } = boot({ stored: "/order?id=abc&token=tok", ageMs: 10 * 60 * 1000 });
  assert.deepEqual(calls.replaced, ["/order?id=abc&token=tok"]);
  // الذاكرة ماتتغيرتش قبل الرجوع (الصفحة الجديدة هي اللي هتسجل نفسها)
  assert.equal(saved(mem), "/order?id=abc&token=tok");
});

test("no jump when the saved page is old, or is the home page, or the app opens on a deep link", () => {
  assert.deepEqual(boot({ stored: "/mahaly", ageMs: 3 * 60 * 60 * 1000 }).calls.replaced, []);
  assert.deepEqual(boot({ stored: "/", ageMs: 1000 }).calls.replaced, []);
  assert.deepEqual(boot({ stored: "/mahaly", path: "/mahaly", ageMs: 1000 }).calls.replaced, []);
  assert.deepEqual(boot({ stored: "/mahaly", path: "/order?id=1&token=t", ageMs: 1000 }).calls.replaced, []);
  assert.deepEqual(boot({ stored: null }).calls.replaced, []);
});

test("a normal browser tab never jumps, even with a saved page", () => {
  assert.deepEqual(boot({ mode: "browser", stored: "/mahaly", ageMs: 1000 }).calls.replaced, []);
});

test("a fresh launch with nothing to restore clears the memory to the home page", () => {
  const { calls, mem } = boot({ path: "/", stored: "/mahaly", ageMs: 3 * 60 * 60 * 1000 });
  assert.deepEqual(calls.replaced, []);
  assert.equal(saved(mem), "/");
});

test("the last page is written when the app goes to the background and when it closes", () => {
  const { mem, listeners } = boot({ stored: "/mahaly", path: "/order?id=1&token=t", ageMs: 1000 });
  assert.equal(typeof listeners.pagehide, "function");
  assert.equal(typeof listeners.beforeunload, "function");
  listeners.pagehide();
  assert.equal(saved(mem), "/order?id=1&token=t");
  listeners.beforeunload();
  assert.equal(saved(mem), "/order?id=1&token=t");
});

test("/return is never saved nor restored", () => {
  const { mem, listeners, calls } = boot({ stored: "/return?id=1&token=t", ageMs: 1000 });
  assert.deepEqual(calls.replaced, []);
  listeners.pagehide();
  assert.notEqual(saved(mem), "/return?id=1&token=t");
});
