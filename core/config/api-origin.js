// عنوان الـAPI اللي الموقع بيتكلمه، ومضيفه — عشان رؤوس الـCSP تتبع نفس البيئة.
//
// الإنتاج هو الافتراضي زي باقي التطبيقات (لو المتغيّر مش مضبوط)، والستيدج بيجي من
// NEXT_PUBLIC_API_BASE بس. قبل كده الـCSP كان حاطط مضيف الإنتاج بالحرف، فأي نشر
// بيشاور على الستيدج كان هيتقفل في المتصفح من غير ما حد يعرف السبب.
const PROD_API = "https://tarcvpgbkznnpsnyxuth.supabase.co/functions/v1/api";

function apiOrigin(raw) {
  let url;
  try {
    url = new URL(String(raw == null ? "" : raw).trim() || PROD_API);
  } catch {
    url = new URL(PROD_API);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") url = new URL(PROD_API);
  return { origin: url.origin, host: url.hostname };
}

module.exports = { PROD_API, apiOrigin };
