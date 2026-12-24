#!/usr/bin/env node
// بناء نسخة Cloudflare من موقع العميل.
//
// نفس نسخة Node المستخدمة على Vercel والـCI (22)، ونفس أمر البناء (next build) جوّه
// محوّل OpenNext، وبعدها بيتم ختم النسخة بـgit_sha عشان /version.json يقول الحقيقة
// (الراوت بيقرا VERCEL_GIT_COMMIT_SHA، وإحنا بنمرّر NEXT_PUBLIC_BUILD_ID هنا).
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const NODE_MAJOR = 22;

function gitSha() {
  const fromEnv = process.env.CF_PAGES_COMMIT_SHA || process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA;
  if (fromEnv) return String(fromEnv).trim();
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

const major = Number(process.versions.node.split(".")[0]);
if (major !== NODE_MAJOR) {
  console.error(`[cloudflare] Node ${NODE_MAJOR}.x مطلوب (زي Vercel والـCI)، اللي شغال دلوقتي ${process.versions.node}`);
  process.exit(1);
}

const sha = gitSha();
if (!sha) {
  console.error("[cloudflare] مش قادر أحدد git_sha — النسخة هتطلع \"dev\" وده مرفوض.");
  process.exit(1);
}

const env = { ...process.env, NEXT_PUBLIC_BUILD_ID: sha };
console.log(`[cloudflare] بناء النسخة ${sha.slice(0, 12)} على Node ${process.versions.node}`);

execFileSync("npx", ["opennextjs-cloudflare", "build"], { cwd: root, stdio: "inherit", env });

const assets = path.join(root, ".open-next", "assets");
const headers = path.join(assets, "_headers");
mkdirSync(assets, { recursive: true });
copyFileSync(path.join(root, "cloudflare", "_headers"), headers);

if (!existsSync(path.join(root, ".open-next", "worker.js")) || !existsSync(headers)) {
  console.error("[cloudflare] البناء ناقص: worker.js أو _headers مش موجود.");
  process.exit(1);
}
console.log("[cloudflare] تمام: .open-next/worker.js + .open-next/assets (فيهم _headers)");
