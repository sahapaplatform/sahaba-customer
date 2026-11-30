import test from "node:test";
import assert from "node:assert/strict";
import { matchPlace } from "../lib/geo.js";

const GOVS = [
  {
    id: 3,
    name_ar: "الإسكندرية",
    name_en: "Alexandria",
    areas: [
      { id: "a1", name_ar: "سموحة", name_en: "Smouha" },
      { id: "a2", name_ar: "سيدي بشر", name_en: "Sidi Bishr" },
    ],
  },
  { id: 1, name_ar: "القاهرة", name_en: "Cairo", areas: [] },
];

test("matches the governorate by its English name", () => {
  assert.deepEqual(matchPlace(GOVS, { principalSubdivision: "Alexandria" }), { gov: "3" });
});

test("Arabic spelling variants of the same governorate all match", () => {
  for (const name of ["الإسكندرية", "الاسكندرية", "اسكندريه", "الإسكندريه"]) {
    assert.deepEqual(matchPlace(GOVS, { principalSubdivision: name }), { gov: "3" }, name);
  }
});

test("an area name falls back to its governorate", () => {
  assert.deepEqual(matchPlace(GOVS, { locality: "سموحة" }), { gov: "3" });
  assert.deepEqual(matchPlace(GOVS, { locality: "Smouha" }), { gov: "3" });
});

test("place words like حي and محافظة do not break the match", () => {
  assert.deepEqual(matchPlace(GOVS, { locality: "حي سموحة" }), { gov: "3" });
  assert.deepEqual(matchPlace(GOVS, { city: "محافظة الإسكندرية" }), { gov: "3" });
});

test("localityInfo names are also tried", () => {
  const geo = { localityInfo: { administrative: [{ name: "Sidi Bishr" }] } };
  assert.deepEqual(matchPlace(GOVS, geo), { gov: "3" });
});

test("unknown or empty places return null so the customer picks manually", () => {
  assert.equal(matchPlace(GOVS, null), null);
  assert.equal(matchPlace(GOVS, {}), null);
  assert.equal(matchPlace(GOVS, { locality: "إسطنبول" }), null);
  assert.equal(matchPlace(GOVS, { locality: "ab" }), null);
});

test("no governorates configured means no match", () => {
  assert.equal(matchPlace([], { principalSubdivision: "Alexandria" }), null);
  assert.equal(matchPlace(null, { principalSubdivision: "Alexandria" }), null);
});
