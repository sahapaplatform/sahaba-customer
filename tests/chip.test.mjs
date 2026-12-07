import test from "node:test";
import assert from "node:assert/strict";
import { chipStyle, hexToRgba, adChip } from "../core/lib/chip.js";

test("hexToRgba: opaque and alpha hex colors", () => {
  assert.equal(hexToRgba("#112233"), "rgba(17,34,51,1.000)");
  assert.equal(hexToRgba("#11223380"), "rgba(17,34,51,0.502)");
  assert.equal(hexToRgba("#aBcDeF"), "rgba(171,205,239,1.000)");
});

test("hexToRgba: invalid input is empty so defaults apply", () => {
  assert.equal(hexToRgba(""), "");
  assert.equal(hexToRgba(null), "");
  assert.equal(hexToRgba("red"), "");
  assert.equal(hexToRgba("#12345"), "");
});

test("chipStyle: background, text color and weight only when valid", () => {
  assert.deepEqual(chipStyle({}), {});
  assert.deepEqual(chipStyle({ bg: "nope", fg: "#fff", weight: 50 }), {});
  // the 8-digit hex (with alpha) goes to CSS as-is; rgba conversion is nameBadge's job
  const s = chipStyle({ bg: "#11223380", fg: "#ffffff", weight: 700 });
  assert.equal(s.background, "#11223380");
  assert.equal(s.color, "#ffffff");
  assert.equal(s.fontWeight, 700);
});

test("adChip: empty text means no chip; text picks the language with fallback", () => {
  assert.deepEqual(adChip({ branch_chip_text_ar: " ", branch_chip_text_en: "" }, "ar"), { text: "", style: {} });
  const r = { branch_chip_text_ar: "عرض", branch_chip_text_en: "promo", branch_chip_bg_color: "#ff0000" };
  assert.equal(adChip(r, "ar").text, "عرض");
  assert.equal(adChip(r, "en").text, "promo");
  assert.equal(adChip({ branch_chip_text_ar: "", branch_chip_text_en: "promo" }, "ar").text, "promo");
  assert.equal(adChip(r, "ar").style.background, "#ff0000");
});

import { planBadge } from "../core/lib/chip.js";

test("planBadge: language-aware text, colors only when valid, empty means none", () => {
  const r = { plan_badge: { plan_badge_text_ar: "برو", plan_badge_text_en: "Pro", plan_badge_color: "#112233", plan_badge_text_color: "#ffffff" } };
  assert.deepEqual(planBadge(r, "ar"), { text: "برو", style: { background: "#112233", color: "#ffffff" } });
  assert.equal(planBadge(r, "en").text, "Pro");
  assert.equal(planBadge({ plan_badge: { plan_badge_text_en: "Pro" } }, "ar").text, "Pro");
  assert.deepEqual(planBadge({ plan_badge: { plan_badge_text_en: "Pro", plan_badge_color: "x" } }, "en").style, {});
  assert.equal(planBadge({ plan_badge: {} }, "ar"), null);
  assert.equal(planBadge({}, "ar"), null);
});
