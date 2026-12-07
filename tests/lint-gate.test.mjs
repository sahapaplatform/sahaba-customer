import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// بوابة الأسماء الحرّة: اسم مستخدم من غير تعريف (زي serverTotal) بيكسر الصفحة على اللايف
// ومش بيتمسك بالبيلد ولا بالتستات، فبنشغّل ESLint بـno-undef قبل النشر.
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("في سكربت lint بيشغّل ESLint على كود الموقع", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.match(String(pkg.scripts.lint || ""), /eslint/);
  assert.match(String(pkg.scripts.lint || ""), /app .*components .*features .*core/);
});

test("الإعداد بيمسك الأسماء الحرّة (no-undef) وبيعرف متغيّرات المتصفح", () => {
  const cfg = read("eslint.config.mjs");
  assert.match(cfg, /"no-undef":\s*"error"/);
  assert.match(cfg, /globals\.browser/);
  assert.match(cfg, /ecmaFeatures:\s*\{\s*jsx:\s*true\s*\}/);
});

test("الـCI بيفشّل البناء لو الـlint وقع", () => {
  const ci = read(".github/workflows/ci.yml");
  assert.match(ci, /npm run lint/);
  const lintAt = ci.indexOf("npm run lint");
  const testAt = ci.indexOf("npm test");
  assert.ok(lintAt > 0 && testAt > lintAt, "الـlint قبل التستات");
});
