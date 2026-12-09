import test from "node:test";
import assert from "node:assert/strict";

// localStorage mock: lib/api.js talks to the browser store, so the tests give it one
const mem = {};
global.localStorage = {
  getItem: (k) => (k in mem ? mem[k] : null),
  setItem: (k, v) => { mem[k] = String(v); },
  removeItem: (k) => { delete mem[k]; },
};
const api = await import("../core/lib/api.js");
const { deviceOrders, upsertDeviceOrder, addActiveOrder, removeActiveOrder, removeDeviceOrder, clearFinishedOrders, getProfile, saveProfile, isFinished } = api;

const reset = () => { Object.keys(mem).forEach((k) => delete mem[k]); };

test("a new order lands at the front of the history with a timestamp", () => {
  reset();
  upsertDeviceOrder({ id: "a", token: "t1", slug: "r1", name: "مطعم", n: 7, total: 120, st: "new" });
  upsertDeviceOrder({ id: "b", token: "t2", slug: "r2", st: "new" });
  const list = deviceOrders();
  assert.equal(list.length, 2);
  assert.equal(list[0].id, "b");
  assert.equal(list[1].id, "a");
  assert.equal(typeof list[0].ts, "number");
});

test("a status update merges in place: position, timestamp and old fields survive", () => {
  reset();
  upsertDeviceOrder({ id: "a", token: "t1", slug: "r1", name: "مطعم", n: 7, total: 120, st: "new" });
  upsertDeviceOrder({ id: "b", token: "t2", slug: "r2", st: "new" });
  const before = deviceOrders()[1].ts;
  upsertDeviceOrder({ id: "a", token: "t1", st: "preparing" });
  const list = deviceOrders();
  assert.equal(list.length, 2);
  assert.equal(list[1].id, "a"); // did not jump to the front
  assert.equal(list[1].st, "preparing");
  assert.equal(list[1].name, "مطعم"); // fields the update did not pass are kept
  assert.equal(list[1].ts, before);
});

test("empty fields in an update never wipe stored ones", () => {
  reset();
  upsertDeviceOrder({ id: "a", token: "t1", slug: "r1", name: "مطعم" });
  upsertDeviceOrder({ id: "a", token: "t1", name: "", slug: undefined, st: "confirmed" });
  const row = deviceOrders()[0];
  assert.equal(row.name, "مطعم");
  assert.equal(row.slug, "r1");
  assert.equal(row.st, "confirmed");
});

test("addActiveOrder writes both the active bar list and the history", () => {
  reset();
  addActiveOrder({ id: "a", token: "t1", slug: "r1", name: "مطعم", total: 55 });
  assert.equal(deviceOrders().length, 1);
  assert.equal(deviceOrders()[0].name, "مطعم");
});

test("removeActiveOrder keeps the history row; clearFinishedOrders drops only finished ones", () => {
  reset();
  addActiveOrder({ id: "a", token: "t1", slug: "r1" });
  upsertDeviceOrder({ id: "b", token: "t2", slug: "r2", st: "delivered" });
  removeActiveOrder("a");
  assert.equal(deviceOrders().length, 2); // history survives the active bar
  clearFinishedOrders();
  const list = deviceOrders();
  assert.equal(list.length, 1);
  assert.equal(list[0].id, "a");
});

test("history is capped at 15 orders, newest kept", () => {
  reset();
  for (let i = 0; i < 20; i++) upsertDeviceOrder({ id: "o" + i, token: "t" + i, slug: "r" });
  const list = deviceOrders();
  assert.equal(list.length, 15);
  assert.equal(list[0].id, "o19");
  assert.equal(list[14].id, "o5");
});

test("removeDeviceOrder deletes only that row", () => {
  reset();
  upsertDeviceOrder({ id: "a", token: "t1" });
  upsertDeviceOrder({ id: "b", token: "t2" });
  removeDeviceOrder("a");
  assert.deepEqual(deviceOrders().map((x) => x.id), ["b"]);
});

test("corrupt stored history reads as empty instead of crashing", () => {
  reset();
  mem["sahaba:orders"] = "{not json";
  assert.deepEqual(deviceOrders(), []);
  mem["sahaba:orders"] = JSON.stringify([{ id: "ok", token: "t" }, { id: "broken" }, null]);
  assert.deepEqual(deviceOrders().map((x) => x.id), ["ok"]);
});

test("profile round-trips and a bad blob reads as empty", () => {
  reset();
  assert.deepEqual(getProfile(), {});
  saveProfile({ customer_name: "أحمد", customer_phone: "01000000000", delivery_address: "شارع ١", building_number: "5" });
  const p = getProfile();
  assert.equal(p.customer_name, "أحمد");
  assert.equal(p.building_number, "5");
  mem["sahaba:profile"] = "{oops";
  assert.deepEqual(getProfile(), {});
});

test("isFinished drives the split between live and finished rows", () => {
  assert.equal(isFinished("delivered"), true);
  assert.equal(isFinished("cancelled"), true);
  assert.equal(isFinished("preparing"), false);
  assert.equal(isFinished(undefined), false);
});

test("status change signal: flagged once, cleared when the customer opens the orders", () => {
  reset();
  upsertDeviceOrder({ id: "a", token: "t1", slug: "r1", st: "new" });
  assert.deepEqual(api.flagStatusChanges(), []); // first sight is not a change
  assert.equal(api.unseenOrders().length, 0);
  upsertDeviceOrder({ id: "a", token: "t1", slug: "r1", st: "preparing" });
  assert.deepEqual(api.flagStatusChanges(), ["a"]);
  assert.deepEqual(api.unseenOrders(), ["a"]);
  assert.deepEqual(api.flagStatusChanges(), []); // same status again: no new buzz, still unseen
  assert.deepEqual(api.unseenOrders(), ["a"]);
  api.markOrdersSeen();
  assert.equal(api.unseenOrders().length, 0);
  removeDeviceOrder("a");
  api.flagStatusChanges();
  assert.equal(api.unseenOrders().length, 0);
});
