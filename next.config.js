const { apiOrigin } = require("./core/config/api-origin");

// نفس عنوان الـAPI اللي الموقع بيستخدمه، عشان رؤوس الـCSP متحطّش مضيف بيئة تانية بالحرف.
// اللايف على Vercel بيتبني بـVERCEL_ENV=production، فمضيفه ثابت على الإنتاج مهما كانت
// إعدادات المتغيّرات (غلطة في متغيّر مايوقفش الموقع)، والـpreview بس هو اللي بيمشي عليها.
const api = apiOrigin(
  process.env.VERCEL_ENV === "production" ? undefined : process.env.NEXT_PUBLIC_API_BASE,
);

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: api.host, pathname: "/storage/v1/object/public/**" }],
    formats: ["image/webp"],
    minimumCacheTTL: 86400,
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        // order links carry a secret token in the URL: never leak it through the Referer header
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        // geolocation=(self): the site asks the browser for the customer's GPS point (delivery distance and the stores around him)
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        // HSTS: the site is https only, and this pins the browser to it for two years.
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        // CSP: every script/style is our own file (Next adds inline bootstrap styles and scripts, so
        // unsafe-inline stays); images come from our own origin, the Supabase storage host and the map
        // tiles (our tiles function first, OSM France as the fallback); the API is the only connect host.
        {
          key: "Content-Security-Policy",
          value: [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline'",
            "style-src 'self' 'unsafe-inline'",
            `img-src 'self' data: blob: ${api.origin} https://*.tile.openstreetmap.fr`,
            "font-src 'self' data:",
            `connect-src 'self' ${api.origin}`,
            "worker-src 'self' blob:",
            "manifest-src 'self'",
            "frame-src 'none'",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "object-src 'none'",
          ].join("; "),
        },
      ],
    }];
  },
};
