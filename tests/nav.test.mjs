import test from "node:test";
import assert from "node:assert/strict";
import { rememberPath, lastPath, freshLaunch, resumePath, standalone } from "../core/lib/nav.js";

const fakeStore = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const fakeWin = (mode) => ({ matchMedia: () => ({ matches: mode === "standalone" }), navigator: { standalone: mode === "ios" } });

test("rememberPath keeps a deep path with its query, and ignores the home page and /return", () => {
  const s = fakeStore();
  assert.equal(rememberPath("/brgr-lab", s, 1000), "/brgr-lab");
  assert.equal(lastPath(s, 1000), "/brgr-lab");
  rememberPath("/order?id=1&token=t", s, 1000);
  assert.equal(lastPath(s, 1000), "/order?id=1&token=t");
  rememberPath("/", s, 1000);
  assert.equal(lastPath(s, 1000), "/order?id=1&token=t");
  rememberPath("/return", s, 1000);
  assert.equal(lastPath(s, 1000), "/order?id=1&token=t");
});

test("lastPath forgets a page older than the window", () => {
  const s = fakeStore();
  rememberPath("/mahaly", s, 0);
  assert.equal(lastPath(s, 60 * 60 * 1000), "/mahaly");
  assert.equal(lastPath(s, 3 * 60 * 60 * 1000), "");
});

test("resumePath only fires on a fresh launch of the installed app", () => {
  const s = fakeStore();
  rememberPath("/brgr-lab", s, 1000);
  assert.equal(resumePath(s, 1000, fakeWin("browser")), "");
  assert.equal(resumePath(s, 1000, fakeWin("standalone")), "/brgr-lab");
  // a reload in the same session is not a fresh launch: no jumping around
  assert.equal(resumePath(s, 1000, fakeWin("standalone")), "");
});

test("freshLaunch is true once per session", () => {
  const s = fakeStore();
  assert.equal(freshLaunch(s), true);
  assert.equal(freshLaunch(s), false);
});

test("standalone reads both the display mode and the iOS flag", () => {
  assert.equal(standalone(fakeWin("standalone")), true);
  assert.equal(standalone(fakeWin("ios")), true);
  assert.equal(standalone(fakeWin("browser")), false);
  assert.equal(standalone(null), false);
});
