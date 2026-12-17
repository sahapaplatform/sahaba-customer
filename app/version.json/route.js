// نسخة الموقع المنشورة: الصفحة بتقراها مرة عند الفتح وكل شوية، ولو اتغيرت بيظهر
// زرار "فيه تحديث" للعميل. المصدر هو hash الكوميت اللي المنصة بينشرها
// (Vercel أو Cloudflare)، وإلا القيمة اللي البناء ختمها في NEXT_PUBLIC_BUILD_ID.
export const dynamic = "force-dynamic";

export function GET() {
  const v =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.CF_PAGES_COMMIT_SHA ||
    process.env.WORKERS_CI_COMMIT_SHA ||
    process.env.NEXT_PUBLIC_BUILD_ID ||
    "dev";
  return new Response(JSON.stringify({ v: String(v).slice(0, 12) }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store, max-age=0, must-revalidate" },
  });
}
