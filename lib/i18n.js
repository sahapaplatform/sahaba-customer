"use client";
import { createContext, useContext, useEffect, useState } from "react";

const T = {
  ar: {
    lang: "English", loading: "جاري التحميل…", err: "حصل خطأ، جرب تاني", retry: "حاول تاني",
    open_now: "مفتوح للطلب", closed_now: "مقفول حالياً", closed: "المطعم مش شغال دلوقتي",
    menu: "المنيو", add: "أضف", sold_out: "خلص", from: "يبدأ من", egp: "ج.م",
    size: "الحجم", size_required: "اختر الحجم", required: "مطلوب", choose_one: "اختر 1", special_requests: "أي طلبات خاصة؟", add_note: "أضف ملاحظة", complete_choices: "كمل باقي الاختيارات عشان تضيفه للسلة", extras: "إضافات", extras_optional: "اختياري", free: "مجاناً",
    notes: "ملاحظات", notes_ph: "مثلاً: بدون بصل، صوص زيادة…", add_to_cart: "أضف للسلة",
    cart: "السلة", empty: "السلة فاضية", empty_hint: "اختار أكلك من المنيو وابدأ الطلب", browse: "اتفرج على المنيو",
    subtotal: "المجموع", service_fee: "رسوم الخدمة", delivery: "التوصيل", discount: "الخصم", total: "الإجمالي",
    checkout: "إتمام الطلب", continue_shopping: "كمل اختيار", clear: "فضّي السلة", view_cart: "عرض السلة",
    order_type: "طريقة الاستلام", delivery_t: "توصيل", pickup: "استلام من المطعم",
    delivery_hint: "هنوصلك لحد باب البيت", pickup_hint: "تاخده بنفسك من المطعم",
    your_details: "بياناتك", name: "الاسم", name_ph: "اسمك إيه؟", phone: "رقم الموبايل", phone_ph: "01xxxxxxxxx",
    address_section: "عنوان التوصيل", zone: "منطقة التوصيل", choose_zone: "اختر المنطقة", address: "العنوان بالتفصيل",
    address_ph: "الشارع ورقم العمارة", landmark: "علامة مميزة", building: "العمارة", floor: "الدور", apt: "الشقة",
    payment: "طريقة الدفع", cash: "كاش", cash_delivery: "كاش عند التوصيل", cash_pickup: "كاش عند الاستلام",
    cash_desc: "تدفع للمطعم لما الطلب يوصلك", cash_desc_pickup: "تدفع في المطعم لما تاخد طلبك",
    card: "كارت بنكي", card_desc: "فيزا أو ماستركارد — دفع آمن أونلاين", wallet: "محفظة موبايل", wallet_desc: "فودافون كاش وأمثالها",
    coupon: "كود خصم", coupon_ph: "اكتب الكود", notes_order: "ملاحظات على الطلب", notes_order_ph: "أي حاجة تحب نقولها للمطعم؟",
    place: "تأكيد الطلب", place_pay: "تأكيد ودفع", working: "جاري الإرسال…", secure: "الطلب محمي بتحقق أمني",
    order: "طلب", order_no: "طلب رقم", status: "حالة الطلب", payment_state: "الدفع", paid: "مدفوع",
    pending: "في انتظار الدفع", cash_due: "كاش عند الاستلام", cash_due_d: "كاش عند التوصيل", failed: "فشل الدفع", pay_now: "ادفع الآن", retry_pay: "حاول الدفع تاني",
    back: "رجوع للمنيو", items: "أصناف", live: "بيتحدث لوحده", updated: "آخر تحديث",
    cash_box_title: "جهّز المبلغ كاش", cash_box_note: "المطعم هيستلم منك المبلغ ده عند التسليم",
    thank: "شكراً لطلبك!", track: "تابع طلبك من هنا",
    s_new: "تم استلام الطلب", s_confirmed: "المطعم أكد الطلب", s_preparing: "جاري التحضير", s_ready: "طلبك جاهز",
    s_out_for_delivery: "في الطريق إليك", s_delivered: "تم التسليم", s_cancelled: "الطلب ملغي",
    d_new: "استلمنا طلبك وهنبلغ المطعم", d_confirmed: "المطعم بدأ يشتغل على طلبك", d_preparing: "الأكل بيتعمل دلوقتي",
    d_ready: "طلبك جاهز", d_out_for_delivery: "الدليفري في الطريق", d_delivered: "بالهنا والشفا", d_cancelled: "تم إلغاء الطلب",
    bad_phone: "اكتب رقم موبايل مصري صح (01xxxxxxxxx)", need_zone: "اختر منطقة التوصيل", need_addr: "اكتب العنوان",
    need_name: "اكتب اسمك", captcha_wait: "استنى لحظة لحد ما التحقق الأمني يخلص",
    captcha_failed: "التحقق الأمني وقع ومكملش. اضغط حاول تاني عشان نعيده",
    coupon_apply: "تطبيق", coupon_checking: "بنتحقق من الكود…", coupon_ok: "الكود اتطبق، اتخصم",
    coupon_hint: "اكتب الكود واضغط تطبيق عشان يتحسب قبل التأكيد", coupon_remove: "شيل الكود",
    quote_failed: "مش قادرين نحسب الإجمالي دلوقتي، جرب تاني",
    home_title: "منيو مطعمك أونلاين", home_sub: "اختار، اطلب، وادفع كاش أو أونلاين",
    open_orders: "افتح منيو مطعم", go: "فتح", notfound: "المطعم غير موجود",
    empty_cat: "مفيش أصناف في القسم ده",
    CAPTCHA_REQUIRED: "التحقق الأمني مطلوب", CAPTCHA_FAILED: "التحقق الأمني فشل، جرب تاني",
    RESTAURANT_UNAVAILABLE: "المطعم مش بيستقبل طلبات حالياً", ITEM_UNAVAILABLE: "صنف من طلبك خلص",
    INVALID_COUPON: "كود الخصم غير صحيح", COUPON_LIMIT_REACHED: "الكود ده وصل لحد استخداماته", COUPON_ALREADY_USED: "انت استخدمت الكود ده قبل كده", RESTAURANT_CLOSED: "المطعم مش شغال دلوقتي", INVALID_WALLET_PHONE: "رقم المحفظة غير صحيح",
    TOO_MANY_PAYMENT_ATTEMPTS: "محاولات دفع كتير، جرب بعد شوية", INVALID_DELIVERY_ZONE: "منطقة التوصيل غير صحيحة",
    NETWORK: "مفيش اتصال بالنت، اتأكد وجرب تاني", TIMEOUT: "الاتصال بطيء، جرب تاني", INTERNAL: "حصل خطأ عندنا، جرب تاني بعد شوية", UPSTREAM_TIMEOUT: "الخدمة بطيئة دلوقتي، جرب تاني",
    CONFLICT: "الطلب اتعمل قبل كده، افتح حالة الطلب", IDEMPOTENCY_CONFLICT: "غيرت الطلب، اضغط تأكيد تاني",
    PAYMENT_METHOD_UNAVAILABLE: "طريقة الدفع دي غير متاحة", RATE_LIMITED: "طلبات كتير في وقت قصير، استنى شوية",
    INVALID_REQUEST: "في بيانات ناقصة أو غير صحيحة", NOT_FOUND: "مش موجود",
  },
  en: {
    lang: "العربية", loading: "Loading…", err: "Something went wrong, try again", retry: "Try again",
    open_now: "Open for orders", closed_now: "Closed now", closed: "The restaurant is not available right now",
    menu: "Menu", add: "Add", sold_out: "Sold out", from: "From", egp: "EGP",
    size: "Size", size_required: "Choose a size", required: "Required", choose_one: "Choose 1", special_requests: "Any special requests?", add_note: "Add a note", complete_choices: "Complete your choices to add to cart", extras: "Extras", extras_optional: "optional", free: "Free",
    notes: "Notes", notes_ph: "e.g. no onions, extra sauce…", add_to_cart: "Add to cart",
    cart: "Cart", empty: "Your cart is empty", empty_hint: "Pick something from the menu to start", browse: "Browse the menu",
    subtotal: "Subtotal", service_fee: "Service fee", delivery: "Delivery", discount: "Discount", total: "Total",
    checkout: "Checkout", continue_shopping: "Keep choosing", clear: "Clear cart", view_cart: "View cart",
    order_type: "How to get it", delivery_t: "Delivery", pickup: "Pickup",
    delivery_hint: "We bring it to your door", pickup_hint: "Pick it up from the restaurant",
    your_details: "Your details", name: "Name", name_ph: "Your name", phone: "Mobile number", phone_ph: "01xxxxxxxxx",
    address_section: "Delivery address", zone: "Delivery zone", choose_zone: "Choose a zone", address: "Full address",
    address_ph: "Street and building number", landmark: "Landmark", building: "Building", floor: "Floor", apt: "Apartment",
    payment: "Payment", cash: "Cash", cash_delivery: "Cash on delivery", cash_pickup: "Cash on pickup",
    cash_desc: "Pay the restaurant when your order arrives", cash_desc_pickup: "Pay at the restaurant when you pick up",
    card: "Card", card_desc: "Visa or Mastercard — secure online payment", wallet: "Mobile wallet", wallet_desc: "Vodafone Cash and similar",
    coupon: "Coupon code", coupon_ph: "Enter code", notes_order: "Order notes", notes_order_ph: "Anything the restaurant should know?",
    place: "Place order", place_pay: "Place order and pay", working: "Sending…", secure: "Protected by a security check",
    order: "Order", order_no: "Order", status: "Status", payment_state: "Payment", paid: "Paid",
    pending: "Awaiting payment", cash_due: "Cash on pickup", cash_due_d: "Cash on delivery", failed: "Payment failed", pay_now: "Pay now", retry_pay: "Retry payment",
    back: "Back to menu", items: "Items", live: "Updates live", updated: "Updated",
    cash_box_title: "Get the cash ready", cash_box_note: "The restaurant collects this amount when you get your order",
    thank: "Thanks for your order!", track: "Track your order here",
    s_new: "Order received", s_confirmed: "Confirmed", s_preparing: "Preparing", s_ready: "Ready",
    s_out_for_delivery: "Out for delivery", s_delivered: "Delivered", s_cancelled: "Cancelled",
    d_new: "We got your order and told the restaurant", d_confirmed: "The restaurant started on your order", d_preparing: "Your food is being made",
    d_ready: "Your order is ready", d_out_for_delivery: "The driver is on the way", d_delivered: "Enjoy your meal", d_cancelled: "The order was cancelled",
    bad_phone: "Enter a valid Egyptian mobile (01xxxxxxxxx)", need_zone: "Choose a delivery zone", need_addr: "Enter your address",
    need_name: "Enter your name", captcha_wait: "Wait a moment for the security check",
    captcha_failed: "The security check dropped out. Tap Try again to restart it",
    coupon_apply: "Apply", coupon_checking: "Checking the code…", coupon_ok: "Coupon applied, you saved",
    coupon_hint: "Enter the code and tap Apply so it counts before you confirm", coupon_remove: "Remove",
    quote_failed: "We can't calculate the total right now, try again",
    home_title: "Your restaurant menu, online", home_sub: "Choose, order, pay cash or online",
    open_orders: "Open a restaurant menu", go: "Open", notfound: "Restaurant not found",
    empty_cat: "No items in this section",
    CAPTCHA_REQUIRED: "Security check required", CAPTCHA_FAILED: "Security check failed, try again",
    RESTAURANT_UNAVAILABLE: "The restaurant is not taking orders", ITEM_UNAVAILABLE: "An item in your order sold out",
    INVALID_COUPON: "Invalid coupon", COUPON_LIMIT_REACHED: "This coupon reached its usage limit", COUPON_ALREADY_USED: "You already used this coupon", RESTAURANT_CLOSED: "The restaurant is not available right now", INVALID_WALLET_PHONE: "Invalid wallet number",
    TOO_MANY_PAYMENT_ATTEMPTS: "Too many payment attempts, try later", INVALID_DELIVERY_ZONE: "Invalid delivery zone",
    NETWORK: "No internet connection, check it and try again", TIMEOUT: "The connection is slow, try again", INTERNAL: "Something went wrong on our side, try again shortly", UPSTREAM_TIMEOUT: "The service is slow right now, try again",
    CONFLICT: "This order already exists, open the order status", IDEMPOTENCY_CONFLICT: "You changed the order, tap confirm again",
    PAYMENT_METHOD_UNAVAILABLE: "Payment method unavailable", RATE_LIMITED: "Too many requests, wait a moment",
    INVALID_REQUEST: "Some details are missing or invalid", NOT_FOUND: "Not found",
  },
};

const Ctx = createContext({ lang: "ar", t: (k) => k, toggle: () => {} });
export function LangProvider({ children }) {
  const [lang, setLang] = useState("ar");
  useEffect(() => { let l = null; try { l = localStorage.getItem("menue:lang"); } catch {} if (l === "en" || l === "ar") setLang(l); }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const toggle = () => { const n = lang === "ar" ? "en" : "ar"; try { localStorage.setItem("menue:lang", n); } catch {} setLang(n); };
  const t = (k) => (T[lang][k] !== undefined ? T[lang][k] : k);
  return <Ctx.Provider value={{ lang, t, toggle }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
export const num = (n) => Number(n || 0).toLocaleString("en", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const money = (n, t) => num(n) + " " + t("egp");
