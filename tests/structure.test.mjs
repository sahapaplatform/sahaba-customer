import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// بنية المشروع بعد إعادة التنظيم: المجلدات المرجعية موجودة، والقديم اتشال،
// والصفحات رقيقة، والألوان والنصوص مش مكتوبة في JSX.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
};

test("المجلدات المرجعية موجودة والقديم اتشال", () => {
  for (const d of ["components/ui", "core/api", "core/i18n", "core/lib", "core/theme", "features/home", "features/store", "features/cart", "features/checkout", "features/orders", "features/pwa", "docs"]) {
    assert.ok(existsSync(join(root, d)), `مجلد ناقص: ${d}`);
  }
  assert.ok(!existsSync(join(root, "lib")), "lib/ القديم لسه موجود");
  assert.ok(existsSync(join(root, "STRUCTURE.md")), "STRUCTURE.md ناقص");
  assert.ok(existsSync(join(root, "docs/BEHAVIOR.md")), "docs/BEHAVIOR.md ناقص");
});

test("كل فيتشر فيه على الأقل hook أو كومبوننت", () => {
  for (const f of readdirSync(join(root, "features"))) {
    const files = readdirSync(join(root, "features", f));
    assert.ok(files.some((n) => n.endsWith(".js") || n.endsWith(".jsx")), `فيتشر فاضي: ${f}`);
  }
});

test("الصفحات رقيقة: مفيش صفحة فوق ٣٢٠ سطر", () => {
  for (const f of walk(join(root, "app")).filter((p) => p.endsWith(".jsx"))) {
    const lines = readFileSync(f, "utf8").split("\n").length;
    assert.ok(lines <= 320, `${f}: ${lines} سطر`);
  }
});

test("مفيش ألوان خام في JSX", () => {
  const jsx = [...walk(join(root, "app")), ...walk(join(root, "components")), ...walk(join(root, "features"))].filter((p) => p.endsWith(".jsx"));
  for (const f of jsx) {
    const m = readFileSync(f, "utf8").match(/#[0-9a-fA-F]{3,8}\b/g);
    assert.equal(m, null, `${f}: ألوان خام ${m && m.join(", ")}`);
  }
});

test("كل hook بيبدأ بـuse client وبيرجّع دالة default", () => {
  for (const f of walk(join(root, "features")).filter((p) => /use[A-Z]\w*\.js$/.test(p))) {
    const src = readFileSync(f, "utf8");
    assert.match(src, /^"use client";/, `${f}: مفيش use client`);
    assert.match(src, /export default function use/, `${f}: مفيش export default`);
  }
});
