import "./globals.css";
import { Cairo, Rubik } from "next/font/google";

const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "600", "700", "800", "900"], display: "swap", variable: "--font-cairo" });
// display face for restaurant names: Rubik carries both Arabic and Latin, so mixed names stay even
const rubik = Rubik({ subsets: ["arabic", "latin"], weight: ["600", "700"], display: "swap", variable: "--font-display" });
import { LangProvider } from "../core/lib/i18n";
import { PwaProvider, UpdateBanner } from "../features/pwa/PwaProvider";
import NavMemory from "../components/NavMemory";
import { PWA_BOOT } from "../core/lib/pwa-boot";
import SplashOut from "../components/SplashOut";
import { BRAND } from "../core/i18n/static.js";
import { THEME_COLOR } from "../core/theme/colors.js";

export const metadata = {
  title: BRAND.title,
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/favicon-32.png", sizes: "32x32", type: "image/png" }, { url: "/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: BRAND.appleTitle, statusBarStyle: "default" },
  description: BRAND.description,
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: THEME_COLOR };

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${rubik.variable}`}>
      <head>
        {/* قبل أي React: يلمّ beforeinstallprompt من أول لحظة ويسجّل عامل الخدمة بدري */}
        <script dangerouslySetInnerHTML={{ __html: PWA_BOOT }} />
        <link rel="preconnect" href="https://tarcvpgbkznnpsnyxuth.supabase.co" crossOrigin="anonymous" />
      </head>
      <body><LangProvider><PwaProvider><NavMemory /><UpdateBanner /><div className="splash" id="splash" aria-hidden="true"><div className="splash-in"><span className="splash-ring" /><img className="splash-logo" src="/logo-horizontal.png" alt="" width="170" height="160" /><span className="splash-tag">{BRAND.splash}</span><span className="splash-bar"><span /></span></div></div>{children}<SplashOut /></PwaProvider></LangProvider></body>
    </html>
  );
}
