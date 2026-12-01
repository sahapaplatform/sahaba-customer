import test from "node:test";
import assert from "node:assert/strict";
import { rememberPath, lastPath, resumePath, standalone, isRoot, currentPath, MAX_AGE_MS } from "../lib/nav.js";

const fakeStore = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), dump: () => m };
};
const fakeWin = (mode) => ({ matchMedia: () => ({ matches: mode === "standalone" }), navigator: { standalone: mode === "ios" } });
const winAt = (path) => {
  const [p, q] = String(path).split("?");
  return { ...fakeWin("standalone"), location: { pathname: p, search: q ? "?" + q : "" } };
};

test("rememberPath keeps a deep path with its query, and skips /return", () => {
  const s = fakeStore();
  assert.equal(rememberPath("/brgr-lab", s, 1000), "/brgr-lab");
  assert.equal(lastPath(s, 1000), "/brgr-lab");
  rememberPath("/order?id=1&token=t", s, 1000);
  assert.equal(lastPath(s, 1000), "/order?id=1&token=t");
  rememberPath("/return?id=1&token=t", s, 1000);
  assert.equal(lastPath(s, 1000), "/order?id=1&token=t");
});

test("going home is remembered too, so a reopen after that starts at home", () => {
  const s = fakeStore();
  rememberPath("/order?id=1&token=t", s, 1000);
  rememberPath("/", s, 2000);
  assert.equal(lastPath(s, 2000), "/");
  assert.equal(resumePath("/", s, 2000, winAt("/")), "");
});

test("lastPath forgets a page older than the window", () => {
  const s = fakeStore();
  rememberPath("/mahaly", s, 0);
  assert.equal(lastPath(s, 60 * 60 * 1000), "/mahaly");
  assert.equal(lastPath(s, MAX_AGE_MS), "");
  assert.equal(lastPath(s, 3 * 60 * 60 * 1000), "");
});

test("lastPath ignores junk", () => {
  const s = fakeStore();
  s.setItem("menue:lastPath", "not json");
  assert.equal(lastPath(s, 1000), "");
  s.setItem("menue:lastPath", JSON.stringify({ p: "mahaly", t: 1000 }));
  assert.equal(lastPath(s, 1000), "");
});

test("resumePath returns the last page only when the installed app opens on the home page", () => {
  const s = fakeStore();
  rememberPath("/order?id=1&token=t", s, 1000);
  // فتحة جديدة للتطبيق المثبت: واقفين على الرئيسية
  assert.equal(resumePath("/", s, 1000, winAt("/")), "/order?id=1&token=t");
  // نفس الحاجة بعد ريفريش على الرئيسية — الذاكرة محفوظة، والرجوع مش بيتكرر لو الرئيسية هي آخر صفحة
  assert.equal(resumePath("/", s, 1000, winAt("/?utm=1")), "/order?id=1&token=t");
  // متصفح عادي: مفيش رجوع
  assert.equal(resumePath("/", s, 1000, { ...winAt("/"), ...fakeWin("browser") }), "");
  // فتحة على صفحة معينة (لينك أو إشعار): سيبها زي ما هي
  assert.equal(resumePath("/order?id=1&token=t", s, 1000, winAt("/order?id=1&token=t")), "");
  assert.equal(resumePath("/mahaly", s, 1000, winAt("/mahaly")), "");
  // الذاكرة فاضية أو قديمة
  assert.equal(resumePath("/", fakeStore(), 1000, winAt("/")), "");
  assert.equal(resumePath("/", s, 1000 + MAX_AGE_MS, winAt("/")), "");
  // iOS كمان
  assert.equal(resumePath("/", s, 1000, { ...winAt("/"), ...fakeWin("ios") }), "/order?id=1&token=t");
});

test("isRoot and currentPath", () => {
  assert.equal(isRoot("/"), true);
  assert.equal(isRoot("/?utm=1"), true);
  assert.equal(isRoot("/mahaly"), false);
  assert.equal(isRoot(""), false);
  assert.equal(currentPath(winAt("/order?id=1&token=t")), "/order?id=1&token=t");
  assert.equal(currentPath(winAt("/")), "/");
});

test("standalone reads both the display mode and the iOS flag", () => {
  assert.equal(standalone(fakeWin("standalone")), true);
  assert.equal(standalone(fakeWin("ios")), true);
  assert.equal(standalone(fakeWin("browser")), false);
  assert.equal(standalone(null), false);
});
