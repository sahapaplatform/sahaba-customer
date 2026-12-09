import test from "node:test";
import assert from "node:assert/strict";

const mem = {};
global.localStorage = {
  getItem: (k) => (k in mem ? mem[k] : null),
  setItem: (k, v) => { mem[k] = String(v); },
  removeItem: (k) => { delete mem[k]; },
};
const { getPoint, savePoint, samePoint, pointQuery } = await import("../core/lib/point.js");
const reset = () => Object.keys(mem).forEach((k) => delete mem[k]);

test("no saved point reads as null", () => {
  reset();
  assert.equal(getPoint(), null);
});

test("a saved point round-trips, rounded to 6 decimals, with its source", () => {
  reset();
  savePoint({ lat: 31.20011234567, lng: 29.91871234567, src: "pin" });
  assert.deepEqual(getPoint(), { lat: 31.200112, lng: 29.918712, src: "pin" });
  savePoint({ lat: 31.2, lng: 29.9 });
  assert.equal(getPoint().src, "gps");
});

test("garbage or out-of-range points are refused and read as empty", () => {
  reset();
  assert.equal(savePoint({ lat: 120, lng: 10 }), null);
  assert.equal(savePoint({ lat: "x", lng: 10 }), null);
  mem["sahaba:point"] = "{oops";
  assert.equal(getPoint(), null);
});

test("samePoint ignores movements under ~10 m and the API query is plain strings", () => {
  assert.equal(samePoint({ lat: 31.2, lng: 29.9 }, { lat: 31.20003, lng: 29.90003 }), true);
  assert.equal(samePoint({ lat: 31.2, lng: 29.9 }, { lat: 31.21, lng: 29.9 }), false);
  assert.equal(samePoint(null, { lat: 1, lng: 1 }), false);
  assert.deepEqual(pointQuery({ lat: 31.2, lng: 29.9 }), { lat: "31.2", lng: "29.9" });
});
