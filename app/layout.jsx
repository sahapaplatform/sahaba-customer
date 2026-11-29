import "./globals.css";
import { Cairo, Inter } from "next/font/google";

const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "600", "700", "800"], display: "swap", variable: "--font-cairo" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "600", "700", "800"], display: "swap", variable: "--font-inter" });
import { LangProvider } from "../lib/i18n";
import ActiveOrders from "../components/ActiveOrders";

export const metadata = {
  title: "سحابة | Sahaba",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "سحابة", statusBarStyle: "default" },
  description: "سحابة: اطلب من متاجرك: توصيل أو استلام، وادفع كاش أو بالكارت أو المحفظة.",
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#FAF6F1" };

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${inter.variable}`}>
      <body><LangProvider><ActiveOrders />{children}</LangProvider></body>
    </html>
  );
}
