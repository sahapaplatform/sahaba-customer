/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "tarcvpgbkznnpsnyxuth.supabase.co", pathname: "/storage/v1/object/public/**" }],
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
      ],
    }];
  },
};
