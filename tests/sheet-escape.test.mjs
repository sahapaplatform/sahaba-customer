// عيب ١٦ ديسمبر ٢٠٢٦: Escape مكانش بيقفل شيت إتمام الطلب — مفيش أي مستمع للكيبورد في الشيت المشترك.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sheet = readFileSync(new URL("../components/ui/Sheet.jsx", import.meta.url), "utf8");

test("الشيت بيسمع Escape ويقفل", () => {
  assert.match(sheet, /window\.addEventListener\("keydown", onKey\)/);
  assert.match(sheet, /if \(e\.key !== "Escape" && e\.key !== "Esc"\) return;/);
  assert.match(sheet, /onClose\(\);/);
});

test("الشيت اللي فوق بس هو اللي يتقفل", () => {
  assert.match(sheet, /const openSheets = \[\];/);
  assert.match(sheet, /if \(openSheets\[openSheets\.length - 1\] !== me\) return;/);
});

test("الشيت المقفول (busy) مايتقفلش بـEscape", () => {
  assert.match(sheet, /if \(locked\) return;/);
});
