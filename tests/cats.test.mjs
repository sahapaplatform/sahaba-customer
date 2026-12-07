import test from "node:test";
import assert from "node:assert/strict";
import { foodCatNames } from "../core/lib/cats.js";

const fc = (ar, en) => ({ id: ar, name_ar: ar, name_en: en ?? null });

test("foodCatNames: the card and the restaurant page show the same admin food categories", () => {
  const r = { food_category_names: [fc("برجر"), fc("بيتزا"), fc("حلويات")] };
  assert.deepEqual(foodCatNames(r, "ar"), ["برجر", "بيتزا", "حلويات"]);
});

test("foodCatNames: English name when it exists, Arabic otherwise", () => {
  const r = { food_category_names: [fc("برجر", "Burger"), fc("حلويات")] };
  assert.deepEqual(foodCatNames(r, "en"), ["Burger", "حلويات"]);
});

test("foodCatNames: no food categories means no line", () => {
  assert.deepEqual(foodCatNames({ food_category_names: [] }, "ar"), []);
  assert.deepEqual(foodCatNames({}, "ar"), []);
  assert.deepEqual(foodCatNames(null, "ar"), []);
});

test("foodCatNames: entries with no usable name are dropped", () => {
  assert.deepEqual(foodCatNames({ food_category_names: [fc("", ""), fc("بيتزا")] }, "ar"), ["بيتزا"]);
});
