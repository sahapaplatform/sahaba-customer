# نسخة Cloudflare من موقع العميل

الموقع على Vercel (خطة Hobby) وده مخالف لشروط Vercel للاستخدام التجاري، فده تجهيز
نسخة بديلة على Cloudflare. **مفيش حاجة اتنشرت ولا أي رابط اتغير** — الحزمة هنا
مستنية موافقة صاحب الحساب.

## ليه Workers مش Pages

`@cloudflare/next-on-pages` (محوّل Pages) متوقف عن التطوير، وسقف الـpeer بتاعه
`next <= 15.5.2` والموقع على `next 15.5.29+` — يعني Pages محتاج تنزيل Next أو
`--legacy-peer-deps` على أدوات مهجورة. البديل الرسمي لـNext 15 على Cloudflare هو
`@opennextjs/cloudflare`، وده بينشر على **Workers + Static Assets** (نفس الخطة
المجانية، ونفس فكرة الدومين المخصص).

## الملفات

| ملف | وظيفته |
| --- | --- |
| `wrangler.jsonc` | اسم الـWorker، نقطة الدخول `.open-next/worker.js`، أصول `.open-next/assets`، `nodejs_compat` |
| `open-next.config.ts` | إعداد OpenNext الافتراضي (مفيش كاش خارجي: صفحات الموقع كلها client-side) |
| `scripts/build-cloudflare.mjs` | يتأكد إن Node 22 (زي Vercel والـCI)، يبني، يختم `NEXT_PUBLIC_BUILD_ID` بـgit_sha، وينسخ `cloudflare/_headers` جوّه الأصول |
| `cloudflare/_headers` | نفس CSP ورؤوس الأمان اللي في `next.config.js` + كاش `/_next/static/*` سنة و`no-store` لـ`/version.json` |
| `.node-version` | `22` — نفس نسخة Node المستخدمة على Vercel |

`/version.json` بقى يقرا `CF_PAGES_COMMIT_SHA` و`WORKERS_CI_COMMIT_SHA` كمان، وإلا
`NEXT_PUBLIC_BUILD_ID` اللي البناء ختمه — يعني نفس سلوك زرار «فيه تحديث».

## البناء والمعاينة

```bash
npm run build:cf     # next build + تحويل OpenNext + _headers
npm run preview:cf   # wrangler dev على 8787
```

## النشر (بعد موافقة صاحب الحساب)

```bash
npx wrangler login
npm run deploy:cf
```

المتغيّر الوحيد اللي بيتحكم في عنوان الـAPI هو `NEXT_PUBLIC_API_BASE` (لو مش مضبوط،
الإنتاج هو الافتراضي زي دلوقتي) — لو النسخة على Cloudflare لازم تتكلم مع نفس الـAPI.

## اللي مش متغيّر

`next.config.js` زي ما هو (رؤوس Vercel شغالة)، ومفيش أي تعديل على الروابط أو على
`public/` غير الملفات اللي فوق.
