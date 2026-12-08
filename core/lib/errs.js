// نص الفشل اللي بيتعرض للعميل — في مكان واحد.
// الترتيب: ترجمة الكود لو الموقع عارفها، وإلا الرسالة اللي السيرفر بعتها مع الرد (`message` عربي جاهز)،
// وإلا الرسالة العامة اللي الشاشة بتبعتها. السيرفر بيرجّع رسالة جاهزة لأسباب زي DELIVERY_NOT_AVAILABLE
// وGOVERNORATE_CLOSED، والعميل لازم يشوف السبب الحقيقي بدل «مش قادرين نحسب الإجمالي دلوقتي».
// في الإنجليزي بنستخدم message_en لو موجودة، عشان الشاشة ما تبقاش عربي في نص إنجليزي.
export const errText = (t, e, fallback = "err", lang = "ar") => {
  const code = e && e.code;
  if (code && t(code) !== code) return t(code);
  if (e) {
    const msg = lang === "en" ? e.serverMessageEn || e.serverMessage : e.serverMessage;
    if (msg) return msg;
  }
  return t(fallback);
};
