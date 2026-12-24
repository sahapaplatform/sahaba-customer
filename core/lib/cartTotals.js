// رقم السلة = رقم الإتمام = رقم الطلب: كله من اقتباس السيرفر.
// الملف ده بيحوّل الاقتباس للي بيتعرض على العميل، وبيكشف إن أسعار السلة المحلية
// (اللي اتحفظت وقت الإضافة) بقت مختلفة عن الاقتباس — سعر اتغيّر، أو اختيار مش موجود
// في المنيو الحالي، أو منيو قديم في الكاش. وقتها الواجهة بتعرض رقم السيرفر وتنبّه العميل.
export const round2 = (n) => Math.round(Number(n || 0) * 100) / 100;

// مجموع السلة المحلي (للمقارنة بس — مش بيتعرض كإجمالي)
export const localSum = (cart = []) => round2(cart.reduce((s, l) => s + Number(l.unit || 0) * Number(l.qty || 0), 0));

// { ready, value, local, changed }: value = رقم السيرفر، وready=false يعني «جاري الحساب»
export function cartMoney(quote, cart = []) {
  const local = localSum(cart);
  if (!quote || quote.subtotal == null) return { ready: false, value: null, local, changed: false };
  const value = round2(quote.subtotal);
  return { ready: true, value, local, changed: Math.abs(value - local) > 0.005 };
}

// قيمة الخصم اللي السيرفر طبّقه (عرض المتجر): مجموع by_funding — بيتعرض كسطر صريح بدل ما يختفي في المجموع
export const offerAmount = (quote) => round2(Number(quote && quote.by_funding && quote.by_funding.restaurant || 0) + Number(quote && quote.by_funding && quote.by_funding.platform || 0));

// المجموع اللي بيتعرض = مجموع السيرفر زي ما هو (نفس اللي بيدفع العميل ونفس مجموع السطور).
// عيب ٢٣ ديسمبر ٢٠٢٦: كان بيتعرض «قبل الخصم» (subtotal + by_funding)، والسطور بتعرض سعر
// بعد الخصم، فعميل شاف سطور ١٧١ و«المجموع» ١٨٠ وسأل عن الـ٩ جنيه. عرض المتجر مطبوخ
// جوّه سعر الوحدة في السيرفر، فإضافته تاني كانت بتخترع فرق مش موجود.
export const netSubtotal = (quote) => round2(Number(quote && quote.subtotal || 0));

// «وفّرت» من عرض المتجر — للعرض بس، مش بيتطرح من أي حاجة (السيرفر خصمه جوّه السعر).
export const savedAmount = (quote) => offerAmount(quote);

// خصم الكوبون — ده بيتطرح فعليًا في الإجمالي، والسيرفر بيرجّعه منفصل عن subtotal.
export const couponDiscount = (quote) => round2(Number(quote && quote.discount || 0));
