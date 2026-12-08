// نص الفشل اللي بيتعرض للعميل — في مكان واحد.
// الترتيب: رسالة السيرفر الجاهزة (`message`، و`message_en` في الإنجليزي) ← ترجمة الموقع للكود ←
// الرسالة العامة اللي الشاشة بتبعتها. السيرفر هو اللي عارف السبب الحقيقي، وترجمة الموقع ممكن تقادم،
// فرسالة السيرفر تكسب دايمًا لما تكون موجودة (مثال: DELIVERY_NOT_AVAILABLE وGOVERNORATE_CLOSED).
export const errText = (t, e, fallback = "err", lang = "ar") => {
  if (e) {
    const msg = lang === "en" ? e.serverMessageEn || e.serverMessage : e.serverMessage;
    if (msg) return msg;
  }
  const code = e && e.code;
  if (code && t(code) !== code) return t(code);
  return t(fallback);
};
