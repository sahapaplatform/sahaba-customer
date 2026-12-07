// صور المتاجر والأصناف: تحويل رابط التخزين لرابط محسّن بالمقاس اللي الشاشة محتاجاه،
// ولو المحسّن رفض (كوتا) الصورة بترجع لملفها الأصلي بدل ما تبوظ.

// Uploaded photos live in Supabase storage at full size (100-260KB each). They are served through the
// site's own image optimizer at the size the screen needs (WebP). If the optimizer ever refuses (quota),
// installImageFallback() in layout switches the tag back to the original file, so a picture never breaks.
const W = [128, 256, 384, 640, 828, 1080];
const STORAGE = "/storage/v1/object/public/";
export const img = (u, w = 600) => {
  if (!u) return "";
  if (u.includes("images.unsplash.com")) return u + (u.includes("?") ? "&" : "?") + "auto=format&fit=crop&w=" + w + "&q=70";
  if (u.includes(STORAGE) && u.startsWith("https://") && !/\.(svg|gif)(\?|$)/i.test(u)) {
    const px = W.find((x) => x >= w * 0.65) || W[W.length - 1];
    return "/_next/image?url=" + encodeURIComponent(u) + "&w=" + px + "&q=75";
  }
  return u;
};
export const installImageFallback = () => {
  if (typeof window === "undefined" || window.__imgFb) return;
  window.__imgFb = true;
  window.addEventListener("error", (e) => {
    const el = e.target;
    if (!el || el.tagName !== "IMG" || el.__fb) return;
    const m = /^\/_next\/image\?url=([^&]+)/.exec(el.getAttribute("src") || "");
    if (!m) return;
    el.__fb = true;
    el.src = decodeURIComponent(m[1]);
  }, true);
};
installImageFallback();
