// شبكة الـ API: عنوان الدالة، الطلب نفسه، والكاش القصير اللي بيمنع رسمة قديمة.
// مفيش هنا شكل رد ولا أي حاجة بتتخزن على جهاز العميل — دول في endpoints.js و storage.js.

export const API = process.env.NEXT_PUBLIC_API_BASE || "https://tarcvpgbkznnpsnyxuth.supabase.co/functions/v1/api";

// the same GET asked twice at once (page open + focus/pageshow events) shares one network call
const flying = {};
export function req(path, opts = {}) {
  const method = (opts.method || "GET").toUpperCase();
  if (method !== "GET") return reqNow(path, opts);
  if (flying[path]) return flying[path];
  const p = reqNow(path, opts).finally(() => { delete flying[path]; });
  flying[path] = p;
  return p;
}
async function reqNow(path, opts = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25000);
  // GETs are live data the admin can change at any moment: skip the browser cache and give every
  // read a unique URL so no CDN or intermediate cache can hand back an older copy.
  const method = (opts.method || "GET").toUpperCase();
  // تثبيت منطقة الدالة على منطقة قاعدة البيانات (eu-west-1) بدل أقرب نقطة للمستخدم
  const raw = method === "GET" ? API + path + (path.includes("?") ? "&" : "?") + "_=" + Date.now() : API + path;
  const url = raw + (raw.includes("?") ? "&" : "?") + "forceFunctionRegion=eu-west-1";
  let r;
  try {
    r = await fetch(url, { ...opts, cache: "no-store", signal: ctl.signal });
  } catch (err) {
    // مفيش نت على الجهاز حاجة، والسيرفر مش راد حاجة تانية: الرسالة لازم تقول اللي حصل فعلاً
    const code = err && err.name === "AbortError" ? "TIMEOUT" : (typeof navigator !== "undefined" && navigator.onLine === false ? "NETWORK" : "UNREACHABLE");
    const e = new Error(code);
    e.code = code;
    e.network = true;
    throw e;
  } finally {
    clearTimeout(timer);
  }
  let j = null;
  try { j = await r.json(); } catch {}
  if (!r.ok) {
    const e = new Error((j && (j.message || j.error)) || "HTTP " + r.status);
    e.code = j && (j.code || (typeof j.error === "string" ? j.error : j.error && j.error.code));
    // الرسالة الجاهزة اللي السيرفر بعتها (message عربي، وmessage_en إنجليزي): بتتحفظ على الخطأ
    // عشان الشاشة تعرضها زي ما هي بدل الرسالة العامة. راجع core/lib/errs.js.
    const txt = (v) => (typeof v === "string" && v.trim() ? v.trim() : "");
    e.serverMessage = j ? txt(j.message) : "";
    e.serverMessageEn = j ? txt(j.message_en) : "";
    e.status = r.status;
    throw e;
  }
  return j;
}

// The last answer is kept (memory + sessionStorage) only as a few-seconds-old paint for going back
// to a page, never as the answer itself: anything older is ignored so an admin edit is never shown stale.
const mem = {};
export const peek = (k, maxAgeMs = 5000) => {
  const hit = mem[k];
  if (hit && Date.now() - hit.t < maxAgeMs) return hit.v;
  try {
    const raw = sessionStorage.getItem("sahaba:c:" + k);
    if (raw) { const h = JSON.parse(raw); if (h && typeof h.t === "number" && Date.now() - h.t < maxAgeMs) return (mem[k] = h).v; }
  } catch {}
  return null;
};
export const keep = (k, v) => { const hit = { t: Date.now(), v }; mem[k] = hit; try { sessionStorage.setItem("sahaba:c:" + k, JSON.stringify(hit)); } catch {} return v; };
