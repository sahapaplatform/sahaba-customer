import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// حارس ضد غلطة حصلت فعلاً: صفحة الطلب استخدمت deviceOrders() من غير ما تستوردها،
// فالبناء نجح والصفحة وقعت على الموبايل. الاختبار ده بيدوّر على أي دالة من lib/api.js
// بتتنادى في أي مكوّن من غير ما تكون مستوردة.

const root = fileURLToPath(new URL("..", import.meta.url));

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next" || name === ".git") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(jsx?|mjs)$/.test(name)) out.push(p);
  }
  return out;
}

test("كل دالة من lib/api.js مستوردة في الملف اللي بتتنادى فيه", () => {
  // الطبقة اتقسمت في المرحلة ١: التصديرات بقت في core/api/*.js + core/lib/uuid.js،
  // وlib/api.js بقى barrel بيعيد تصديرها. الحارس بيتأكد من نفس الحاجة على الملفات الجديدة.
  const apiFiles = ["core/api/http.js", "core/api/endpoints.js", "core/api/storage.js", "core/api/media.js", "core/lib/uuid.js"];
  const api = apiFiles.map((f) => readFileSync(join(root, f), "utf8")).join("\n");
  const exported = [...api.matchAll(/export const (\w+) = \(/g)].map((m) => m[1]);
  assert.ok(exported.includes("deviceOrders"), "قرينا تصديرات lib/api.js");

  const files = [...walk(join(root, "app")), ...walk(join(root, "components")), ...walk(join(root, "features"))];
  const problems = [];
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    const imported = new Set();
    for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*["'][^"']*lib\/api["']/g)) {
      for (const part of m[1].split(",")) {
        const name = part.trim().split(/\s+as\s+/)[0].trim();
        if (name) imported.add(name);
      }
    }
    for (const name of exported) {
      if (!new RegExp(`\\b${name}\\(`).test(src)) continue;
      if (!imported.has(name)) problems.push(`${relative(root, file)}: ${name}()`);
    }
  }
  assert.deepEqual(problems, [], "دوال مستخدمة من غير استيراد:\n" + problems.join("\n"));
});
