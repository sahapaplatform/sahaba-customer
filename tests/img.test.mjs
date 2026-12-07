import test from "node:test";
import assert from "node:assert/strict";
import { img } from "../core/lib/api.js";

const S = "https://tarcvpgbkznnpsnyxuth.supabase.co/storage/v1/object/public/menu-media/m/a.jpg";
test("storage photos go through the optimizer at a fitting width", () => {
  const u = img(S, 400);
  assert.ok(u.startsWith("/_next/image?url=" + encodeURIComponent(S)));
  assert.match(u, /&w=(256|384)&q=75$/);
  assert.match(img(S, 900), /&w=640|&w=828/);
});
test("other urls are untouched or keep the unsplash sizing", () => {
  assert.equal(img(""), "");
  assert.equal(img("https://example.com/a.png"), "https://example.com/a.png");
  assert.match(img("https://images.unsplash.com/x", 300), /w=300&q=70$/);
  assert.equal(img(S.replace(".jpg", ".svg")), S.replace(".jpg", ".svg"));
});
