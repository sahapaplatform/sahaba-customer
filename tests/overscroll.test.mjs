import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// السحب للتحديث في كروم بيتقفل لما الصفحة (html) يكون عليها overscroll-behavior-y:none.
// كان متقفول على الموقع كله، فالتليفون ما كانش بيعرف يعمل ريفريش — دلوقتي بيتقفل وقت الشيت بس.
test("السحب للتحديث شغال على الموقع، ومتقفول بس وقت ما شيت مفتوح", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /html\{[^}]*overscroll-behavior-y:none/, "مفيش قفل عام على html");
  assert.match(css, /html\.sheet-open\{overscroll-behavior-y:none\}/);
});

test("الشيت هو اللي بيقفل السحب للتحديث ويفتحه تاني لما يقفل", () => {
  const scrim = readFileSync(new URL("../components/ui/Scrim.jsx", import.meta.url), "utf8");
  assert.match(scrim, /useSheetLock\(\)/);
  const lock = readFileSync(new URL("../core/lib/sheet-lock.js", import.meta.url), "utf8");
  assert.match(lock, /SHEET_LOCK_CLASS = "sheet-open"/);
  assert.match(lock, /classList\.add\(SHEET_LOCK_CLASS\)/);
  assert.match(lock, /classList\.remove\(SHEET_LOCK_CLASS\)/);
  assert.match(lock, /locks === 0/, "الكلاس يتشال بس لما آخر شيت يقفل");
  const inst = readFileSync(new URL("../features/pwa/InstallButton.jsx", import.meta.url), "utf8");
  assert.match(inst, /useSheetLock\(open\)/);
});
