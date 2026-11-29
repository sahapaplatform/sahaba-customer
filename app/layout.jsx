import "./globals.css";
import { Cairo, Inter } from "next/font/google";

const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "600", "700", "800"], display: "swap", variable: "--font-cairo" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "600", "700", "800"], display: "swap", variable: "--font-inter" });
import { LangProvider } from "../lib/i18n";
import ActiveOrders from "./ActiveOrders";

export const metadata = {
  title: "Menue — منيو مطعمك أونلاين",
  description: "اطلب من منيو مطعمك: توصيل أو استلام، وادفع كاش أو بالكارت أو المحفظة.",
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#FAF6F1" };

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${inter.variable}`}>
      <body><LangProvider><ActiveOrders />{children}</LangProvider></body>
    </html>
  );
}
