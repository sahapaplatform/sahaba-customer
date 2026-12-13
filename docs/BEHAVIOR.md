# قايمة السلوك — موقع العميل

كل سلوك بيشوفه العميل، ومكانه في الكود بعد التنظيم، والدليل إنه لسه شغال زي ما هو.
الدليل واحد من تلاتة: **تست** (اسم الملف في `tests/`)، **لقطة** (في `customer-local/` بره الريبو)، أو **مراجعة كود** لما مفيش تغطية آلية.

## الرئيسية

| السلوك | المكان | الدليل |
| --- | --- | --- |
| تحديد موقع العميل: المحفوظ أول، وإلا GPS، والعميل يصححه بسحب الدبوس | `features/home/useRestaurants.js` | تست `point` + لقطة `s1-pointsheet` |
| قايمة المتاجر اللي بتوصّل لنقطة العميل، الأقرب الأول، مع `zone_covered` | `features/home/useRestaurants.js` | لقطة `s1-home` + قراءة `/restaurants` لايف |
| رسالة «مش بنوصّل منطقتك» بتراعي المتاجر اللي بتوصّل بمندوبها | `features/home/useRestaurants.js` + `app/page.jsx` | مراجعة كود |
| التصنيفات الرئيسية (أنواع المتاجر) والفرعية (تصنيفات الأكل) | `features/home/useRestaurants.js` + `features/home/*` | تست `store-types` + `cats` + لقطة `s1-catssheet` |
| بلوك المتاجر المميزة في مواضعه، والمتجر المقفول إعلانه بيختفي | `features/home/useRestaurants.js` + `core/lib/ads.js` | تست `ads` |
| المتجر المقفول بيظهر بكارت «مغلق» بغلاف رمادي | `features/home/RestaurantCard.jsx` | لقطة `s14-home` |
| الرجوع للرئيسية بيرجّع العميل لنفس مكان السكرول | `app/page.jsx` (sessionStorage `menue:homeY`) | مراجعة كود |
| اللغة عربي/إنجليزي واتجاه RTL | `core/i18n/*` + `core/lib/i18n.js` | لقطات كل الشاشات |

## صفحة المتجر

| السلوك | المكان | الدليل |
| --- | --- | --- |
| المنيو حي: كاش ٥ ثواني، تحديث عند الفتح وعند رجوع التاب وكل ٢٠ ثانية | `features/store/useMenu.js` | مراجعة كود + لقطة `s17-store` |
| صنف خلص وهو في السلة بيتشال والعميل يشوف السبب | `features/cart/useCart.js` | مراجعة كود |
| سعر اتغير في المنيو → سطر السلة بيتحدّث | `features/cart/useCart.js` (`lineUnit`) | تست `price` |
| كل الشيتات (صنف/سلة/شيك أوت/تبديل) خطوة واحدة في هيستوري المتصفح، والرجوع يقفلها | `app/[slug]/page.jsx` | لقطات `s1-itemsheet` / `s1-cart` |
| السلة بتتفضى بعد تأكيد الطلب الناجح، ومابتترجعش من تاب تاني مفتوح (الحفظ مربوط بتغيّر السلة، والتابات بتتبع التخزين) | `features/checkout/CheckoutSheet.jsx` + `features/cart/useCart.js` | تست `cart-clear` |
| السلة لكل متجر لوحدها، ومفيش خلط أصناف بين متجرين | `features/cart/useCart.js` (`menue:cart:<slug>` + `menue:cartOwner`) | سيناريو متصوّر `s10b-othercart` |
| سلة متجر تاني → شيت سؤال قبل أي إضافة، و«لا» مبيغيّرش حاجة | `features/cart/useCart.js` + `app/[slug]/page.jsx` | سيناريو متصوّر `s10b-othercart` + `s10b-othercart-done` |
| زرار + للأصناف البسيطة، وشيت تفاصيل للأصناف اللي ليها أحجام/إضافات | `features/store/MenuItemCard.jsx` + `features/cart/useCart.js` | لقطة `s1-itemsheet` |
| تحكم الكمية على البطاقة: «+» دائري لما الصنف مش في السلة، و«− ١ +» ظاهر على طول لما يبقى في السلة (مفيش انهيار لشارة بعد ثانيتين) | `features/store/MenuItemCard.jsx` + `app/globals.css` | تست `item-card-qty` |
| تمييز سعر الخصم بلون شارة الخصم | `app/[slug]/page.jsx` + `core/lib/price.js` | مراجعة كود |

## السلة والشيك أوت

| السلوك | المكان | الدليل |
| --- | --- | --- |
| الكمية، الحذف عند الصفر، والإجمالي | `features/cart/useCart.js` + `features/cart/CartSheet.jsx` | لقطة `s1-cart` |
| توصيل/استلام حسب المتجر ونقطة العميل | `core/lib/card.js` + `features/checkout/CheckoutSheet.jsx` | تست `card` |
| متجر استلام فقط (`accepts_delivery = false`): تنبيه «استلام من المكان فقط» فوق طريقة الاستلام، بدل ما زرار التوصيل يختفي من غير تفسير | `features/checkout/CheckoutSheet.jsx` | لقطة `s26-pickup-only` |
| أقل طلب: التحذير جنب «المجموع» اللي بيتحسب عليه، بنص «قبل التوصيل والرسوم» | `features/checkout/CheckoutSheet.jsx` | لقطة `s15-pay-cash` |
| طرق الدفع: اللي رجع من السيرفر بس، غير المتاح مبيظهرش، سطر محايد لو طريقة واحدة، وحالة «مش متاح دلوقتي» بزرار إعادة محاولة | `core/lib/pay.js` + `features/checkout/CheckoutSheet.jsx` | تست `payment-methods` + لقطات `s15-pay-*` |
| الزرار المقفول شكله مقفول (رمادي) والمفتوح أخضر | `app/globals.css` (`.btn.off`) | لقطتا `s15-pay-cash` (مقفول) و `s16-pay-card-ok` (مفتوح) |
| الكوبون: تطبيق، رفض، ورسالة واضحة | `features/checkout/CheckoutSheet.jsx` + `core/lib/coupon.js` | تست `coupon` |
| السعر كله من الخادم (`/quote`) — الموقع مبيحسبش رسوم بنفسه، و`calc_at_confirm` | `features/checkout/useQuote.js` + `core/lib/api` | مراجعة كود + لقطة `z-slow-cmp` |
| الاقتباس بطيء → skeleton في الرسوم والإجمالي والزرار بدون رقم | `features/checkout/useQuote.js` | لقطة `z-slow-cmp` |
| السعر اتغيّر قبل التأكيد → رسالة وتحديث قبل الطلب | `features/checkout/CheckoutSheet.jsx` | مراجعة كود |
| رد السيرفر فيه رسالة (`message`) → بتتعرض زي ما هي في شريط الشيك أوت وصفحة الطلب. الأولوية: رسالة السيرفر ← ترجمة الموقع للكود ← الرسالة العامة (مثال: `DELIVERY_NOT_AVAILABLE` و`GOVERNORATE_CLOSED`) | `core/lib/errs.js` + `features/checkout/useQuote.js` + `features/checkout/CheckoutSheet.jsx` + `features/orders/useOrder.js` | تست `error-text` + لقطة `s27-server-message` |
| متجر استلام-بس (`accepts_delivery = false`) أو محافظة مقفولة: التوصيل مقفول من أول الشيك أوت (الزرار مختفي)، الاستلام مختار لوحده، والإجمالي من غير سطر توصيل، والسبب من السيرفر في تنبيه — كمان لو الفلاج اتغير والشيت مفتوح | `features/checkout/CheckoutSheet.jsx` + `features/checkout/useQuote.js` | تست `delivery-blocked` + لقطة `s28-pickup-checkout` |
| رسالة رفض الدفع أو الإلغاء بتفضل على الشاشة بعد التحديث الناجح اللي بعده، وبتتمسح بس لما العميل يبدأ فعل جديد (`actErr` منفصل عن خطأ القراءة) — ومكانها جنب زرار الدفع/تأكيد الإلغاء نفسه (مش آخر الصفحة) | `features/orders/useOrder.js` + `app/order/page.jsx` | تست `action-error-stays` + لقطة `s29-action-error-stays` |
| طلب مكرر بالضغط مرتين → مفتاح واحد | `features/checkout/CheckoutSheet.jsx` + `core/lib/api` | تست `checkout-key` |
| المتجر اتقفل والشيت مفتوح → بانر والطلب مقفول | `features/checkout/CheckoutSheet.jsx` | تست `closed-checkout` |
| اللي كتبه العميل بيفضل في التاب (مسودة الشيك أوت) | `features/checkout/CheckoutSheet.jsx` (sessionStorage) | مراجعة كود |

## صفحة الطلب وطلباتي

| السلوك | المكان | الدليل |
| --- | --- | --- |
| تحديث الحالة: ١٠ ثواني (و٥ بعد الدفع لحد ٣٠ ثانية) + رجوع التاب + رسالة السيرفس وركر | `features/orders/useOrder.js` | تست `alerts` + `pending-payment` |
| تنبيه صوتي عند تغيّر الحالة، والصوت بيفتح بأول لمسة | `features/orders/useOrder.js` + `core/lib/alerts.js` | تست `alerts` |
| توكن الطلب مش في الـURL، وبيتشال منه لو اللينك قديم | `features/orders/useOrder.js` | مراجعة كود |
| لوجو المطعم الصح من سجل الجهاز، ومبيتسرّبش من طلب قبله | `app/order/page.jsx` | تست `order-logo` |
| خطوات التتبع: الخطوة بتتقفل بـ✓ بس لما حالة الطلب توصلها فعلاً، والخطوة اللي لسه مجاتش مابتعرضش أيقونة ولا علامة صح (عيب #457: ✅ بتاعة «المكان أكد الطلب» كانت بتتقري كإنها خلصت) | `core/lib/steps.js` + `app/order/page.jsx` | تست `order-steps` |
| سجل الجهاز بيخزن حالة وطريقة الدفع لكل طلب | `features/orders/useOrder.js` | تست `pending-payment` |
| استكمال الدفع، الإلغاء، والاستلام | `features/orders/useOrder.js` | تست `pending-payment` (نص) — **السلوك الحقيقي مش متجرب** (شوف تحت) |
| كود الاستلام: بيظهر لطلب الاستلام بس (٤ أرقام كبيرة)، وبيفضل ظاهر لحد التسليم أو الإلغاء وبعدها بيختفي، ولو السيرفر رجّع الحقل فاضي البلوك مبيظهرش خالص | `features/orders/PickupCode.jsx` | لقطات `s19-pickup-*` + `s25-*` |
| تنبيه الإشعارات على صفحة الطلب: تنبيه بيج هادي (مش إيرور أحمر) لما إذن الإشعارات مقفول، وبيختفي بعد التسليم أو الإلغاء | `features/orders/OrderPushCard.jsx` | لقطات `s25-ready` / `s25-cancelled` |
| كود المندوب بقى لطلب التوصيل بس، وطلب الاستلام مبيشوفوش | `app/order/page.jsx` | لقطة `s18-delivery` |
| «طلباتي»: قايمة الطلبات وحالة كل واحد | `app/orders/page.jsx` | تست `orders` + لقطة `s17-orders-empty` |
| التثبيت كتطبيق وإشعارات الويب | `features/pwa/*` | تست `pwa` |

| شاشة الافتتاح بتختفي بكلاس `.out` (CSS)، وممنوع تتشال من الـDOM: هي جزء من شجرة React، وحذفها كان بيكسر أول تنقّل داخلي («طلباتي» من صفحة المتجر → Application error) | `components/SplashOut.jsx` + `app/globals.css` | تست `splash-dom` |

## اللي مش متجرب على بيئة حقيقية

حالات الطلب الحقيقية (مؤكد، بيتحضّر، جاهز، خرج للتوصيل، اتسلّم، دفع ناجح، إلغاء، استلام، بوش) **مش متصوّرة على متجر حقيقي لسه**، لأن:
- مفيش staging: فيه متاجر `is_test` على نفس قاعدة اللايف (`demo` و`test-full-look`)، والاختبار عليها مسموح ومعتمد.
- الأوردر الحقيقي وتقليب الحالات بيتعملوا من وكيل الاستلام اللي معاه صلاحية الداتابيز، والموقع بيصوّر بس.
- كود الاستلام نفسه لسه مش منشور على السيرفر، فالواجهة متأكدة بلقطات على ردود مزيّفة لحد ما ينشر.

اللي اتغطى بدل كده: قراءة الكود سطر بسطر + تستات نصية بتراقب الشروط (`pending-payment`, `alerts`) + لقطات لحالات الصفحة اللي مش محتاجة طلب حقيقي (خطأ، فاضية) + لقطات على ردود مزيّفة لحالات كود الاستلام.

## قواعد البنية المحمية بالتستات

- `tests/imports.test.mjs`: مفيش `features/*` بيستورد من `features/*` تاني، و`lib/` القديم اتشال.
- `tests/checkout-key.test.mjs`, `tests/price.test.mjs`: مسار الفلوس (الاقتباس والمفتاح).
