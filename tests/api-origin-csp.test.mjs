import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

// الحارس ده اتولد من صف e78beb69: رؤوس الـCSP كانت حاطّة مضيف الإنتاج بالحرف، فأي نشر
// بيشاور على الستيدج (قناة preview) كان المتصفح هيقفل الـAPI عليه. الاختبار بيتأكد إن
// المضيف بيتبع NEXT_PUBLIC_API_BASE، وإن الإنتاج هو الافتراضي لو المتغيّر مش مضبوط.

const require = createRequire(import.meta.url);
const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const { apiOrigin, PROD_API } = require("../core/config/api-origin.js");

const PROD_HOST = "tarcvpgbkznnpsnyxuth.supabase.co";
const STAGING_API = "https://pwwixjkpgworyhprkakh.supabase.co/functions/v1/api";

test("من غير متغيّر: الإنتاج هو الافتراضي", () => {
  assert.deepEqual(apiOrigin(undefined), { origin: "https://" + PROD_HOST, host: PROD_HOST });
  assert.deepEqual(apiOrigin(""), { origin: "https://" + PROD_HOST, host: PROD_HOST });
  assert.equal(apiOrigin(PROD_API).host, PROD_HOST);
});

test("عنوان الستيدج بيرجّع مضيف الستيدج", () => {
  const a = apiOrigin(STAGING_API);
  assert.equal(a.host, "pwwixjkpgworyhprkakh.supabase.co");
  assert.equal(a.origin, "https://pwwixjkpgworyhprkakh.supabase.co");
});

test("مسافات أو سلاش في الآخر مابتكسرش العنوان", () => {
  assert.equal(apiOrigin("  " + STAGING_API + "/  ").host, "pwwixjkpgworyhprkakh.supabase.co");
});

test("قيمة بايظة بترجع للإنتاج بدل ما تسيب الـCSP فاضي", () => {
  assert.equal(apiOrigin("not a url").host, PROD_HOST);
  assert.equal(apiOrigin("ftp://example.com/api").host, PROD_HOST);
});

test("next.config.js بياخد المضيف من العنوان مش بالحرف", () => {
  const cfg = read("next.config.js");
  assert.match(cfg, /VERCEL_ENV === "production"/, "اللايف على Vercel ثابت على الإنتاج");
  assert.match(cfg, /process\.env\.NEXT_PUBLIC_API_BASE/);
  assert.doesNotMatch(cfg, new RegExp(PROD_HOST), "مفيش مضيف إنتاج مكتوب بالحرف في next.config.js");
  assert.match(cfg, /img-src[^\n]*\$\{api\.origin\}/);
  assert.match(cfg, /connect-src[^\n]*\$\{api\.origin\}/);
  assert.match(cfg, /hostname:\s*api\.host/);
});

test("الـCSP الافتراضي (إنتاج) لسه بيسمح بمضيف الإنتاج وبس", async () => {
  const cfg = require("../next.config.js");
  const csp = (await cfg.headers())[0].headers.find((h) => h.key === "Content-Security-Policy").value;
  const connect = csp.split(";").map((s) => s.trim()).find((s) => s.startsWith("connect-src"));
  assert.equal(connect, "connect-src 'self' https://" + PROD_HOST);
  const img = csp.split(";").map((s) => s.trim()).find((s) => s.startsWith("img-src"));
  assert.ok(img.includes("https://" + PROD_HOST));
  assert.ok(img.includes("https://*.tile.openstreetmap.fr"));
  assert.equal(cfg.images.remotePatterns[0].hostname, PROD_HOST);
});
