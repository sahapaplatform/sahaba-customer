# سحابة — موقع العميل (sahaba-customer)

موقع المنيو للعميل. Next.js 14 (App Router)، بيتكلم مع الـ Edge Functions `api` (المنيو والطلبات) و`push` (اشتراك إشعارات الطلب) في Supabase.

## هيكل الكود

```
app/                    الصفحات (راوتس)
  page.jsx              الرئيسية          [slug]/page.jsx   صفحة المطعم
  order/page.jsx        تتبع الطلب       orders/page.jsx    طلباتي
  return/page.jsx       رجوع الدفع        error.jsx  layout.jsx  globals.css
components/             المشترك بين أكتر من فيتشر
  ui/                   Sheet · Scrim · MoneyRow
  PointSheet.jsx  MapPicker.jsx  PayScreen.jsx  PayIcons.jsx  SplashOut.jsx  NavMemory.jsx
core/
  api/                  http · endpoints · storage · media — كل نداءات السيرفر
  i18n/                 ar · en · index — t() وmoney() وLangProvider
  lib/                  منطق نقي مختبَر: price · card · point · nav · chip · cats · ads
                        · coupon · storetypes · nameparts · dragscroll · sheet-lock · pwa · alerts · push
  theme/                tokens.css (كل المتغيرات) · colors.js (ألوان الـJS)
features/               كل فيتشر في مجلده: home · store · cart · checkout · orders · pwa
tests/                  node --test
public/                 الأيقونات والمانيفست (PWA) وsw.js عامل الخدمة
```

قاعدة: **مفيش فيتشر بيستورد من فيتشر**. اللي بينهم بيتحط في `components/` أو `core/`.

## قواعد التوسعة

- أي جزء واجهة جديد = مكوّن جديد في `components/` تحت القسم المناسب، والصفحة تفضل رفيعة.
- أي نداء باك إند يتضاف كدالة في `lib/api.js` — ممنوع fetch مباشرة من المكونات.
- أي نص بيظهر للمستخدم يتضاف مفتاحه عربي/إنجليزي في `lib/i18n.js` ويُستخدم بـ `t("key")`.
- مفيش بيانات ثابتة: كل المطاعم والأصناف والأسعار بتيجي من الـ API.
- الألوان والمسافات من متغيرات `globals.css` (--sp-* و--fs-*) عشان الشكل يفضل موحد.

## الأسعار (مهم)

كل رقم فلوس بيظهر للعميل بييجي من السيرفر — الواجهة مابتحسبش أي مبلغ.

- الاقتباس: `POST {API}/quote` (edge function `api` في `supabase/functions/api/public.ts`).
- اللي بيحسب فعلاً: دالة قاعدة البيانات **`private.quote_order(restaurant_id uuid, payload jsonb)`**.
  هي اللي بترجع `subtotal` و`service_fee` و`delivery_fee` و`tax` و`discount` و`total` و`coupon` و`by_funding` و`min_order`.
- معادلة رسوم الخدمة جوه الدالة:
  `fee = round( greatest(subtotal − discount − by_funding.platform, 0) × customer_pct / 100 + customer_fixed , 2 )`
  و`total = subtotal + fee + delivery + tax − discount`. الضريبة صفر بقرار ٧ ديسمبر ٢٠٢٦ (السطر محفوظ معلّق في الدالة).
- قبل ما الاقتباس يوصل، الشيك أوت بيكتب «تُحسب عند التأكيد»، وبعد ثانية بيعرض skeleton بدل النص. مفيش تقدير محلي في أي مكان.
- لو احتجنا مطابقة محلية بعدين: نفس المعادلة بالحرف، والأساس بيخصم `by_funding.platform` كمان — مش النسبة على الـ`subtotal` لوحده (ده اللي كان بيعمل فرق ٠.١ ج.م).

## التطوير

```
npm install
npm run dev      # تطوير محلي
npm run build    # تأكد إن البناء ناجح قبل أي push
```

النشر تلقائي على Vercel مع كل push على main. الدومين الحالي: sahabah.vercel.app

<!-- deploy retrigger 2026-11-30 -->

## PWA والإشعارات

- الموقع قابل للتثبيت: `public/manifest.webmanifest` + `public/sw.js`. زرار "ثبت التطبيق" بيظهر في الصفحة الرئيسية وصفحة المطعم (لما السلة فاضية)، وبيستخدم دعوة المتصفح أو بيعرض خطوات التثبيت اليدوية على آيفون.
- زرار "فيه تحديث": `app/version.json` بيرجّع رقم نسخة النشر، والصفحة بتقارنه كل شوية؛ لما يتغير بيظهر شريط التحديث اللي بيمسح الكاش ويعيد التحميل.
- إشعارات حالة الطلب (اتأكد / بيتحضر / جاهز / في الطريق / اتسلم / ملغي): Web Push عادي بـVAPID — مجاني بالكامل، مفيش حساب Firebase ولا مفتاح مدفوع ولا كارت، وخدمة الإرسال بتاعة المتصفح نفسه. العميل بيدوس "فعّل الإشعارات" مرة واحدة بعد أول طلب، والاشتراك بيتربط بكل طلب جديد من غير سؤال.
- الإرسال من السيرفر: تريجر `push_order_status` على `orders` (Supabase) بينادي دالة `push/send` عن طريق `pg_net`، والدالة بتشفّر وتبعت للمتصفح. مفيش أي إرسال من المتصفح نفسه.
- الأسرار (في Supabase secrets، مش في الريبو): `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `PUSH_SEND_SECRET`. المفتاح العام بس هو اللي في الكود (`lib/push.js`) لأنه مش سر.

النشر تلقائي على Vercel مع كل push على main. الدومين الحالي: sahabah.vercel.app
<!-- deploy-check -->
<!-- deploy-check-2 -->
<!-- redeploy-on-new-account -->
