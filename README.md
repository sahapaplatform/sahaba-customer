# سحابة — موقع العميل (menue-customer)

موقع المنيو للعميل. Next.js 14 (App Router)، بيتكلم مع الـ Edge Function `api` في Supabase بس.

## هيكل الكود

```
app/                    الصفحات (راوتس) — كل صفحة رفيعة وبتجمّع مكونات
  page.jsx              الرئيسية: اختيار المحافظة/الحي/المنطقة وقائمة المطاعم
  [slug]/page.jsx       صفحة المطعم: الهيدر، الأقسام، الأصناف، السلة
  order/page.jsx        تتبع الطلب
  return/page.jsx       رجوع الدفع من Paymob
  layout.jsx            الخطوط، الاتجاه RTL، LangProvider، ActiveOrders
components/
  ActiveOrders.jsx      شريط الطلبات الجارية (بيظهر في كل الصفحات)
  home/                 مكونات الرئيسية: PlacePicker, RestaurantCard
  menu/                 مكونات صفحة المطعم: RestaurantHeader, CategoryNav,
                        MenuItemCard, ItemSheet, CartSheet, CheckoutSheet, Scrim
lib/
  api.js                كل نداءات الـ API + التخزين المحلي (localStorage)
  i18n.js               الترجمة عربي/إنجليزي (LangProvider وt() وmoney)
public/                 الأيقونات والمانيفست (PWA)
```

## قواعد التوسعة

- أي جزء واجهة جديد = مكوّن جديد في `components/` تحت القسم المناسب، والصفحة تفضل رفيعة.
- أي نداء باك إند يتضاف كدالة في `lib/api.js` — ممنوع fetch مباشرة من المكونات.
- أي نص بيظهر للمستخدم يتضاف مفتاحه عربي/إنجليزي في `lib/i18n.js` ويُستخدم بـ `t("key")`.
- مفيش بيانات ثابتة: كل المطاعم والأصناف والأسعار بتيجي من الـ API.
- الألوان والمسافات من متغيرات `globals.css` (--sp-* و--fs-*) عشان الشكل يفضل موحد.

## التطوير

```
npm install
npm run dev      # تطوير محلي
npm run build    # تأكد إن البناء ناجح قبل أي push
```

النشر تلقائي على Vercel مع كل push على main. الدومين الحالي: sahabah.vercel.app

<!-- deploy retrigger 2026-11-30 -->
