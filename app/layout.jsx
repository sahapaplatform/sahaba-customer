import "./globals.css";
import { LangProvider } from "../lib/i18n";
import ActiveOrders from "./ActiveOrders";

export const metadata = {
  title: "Menue — منيو مطعمك أونلاين",
  description: "اطلب من منيو مطعمك: توصيل أو استلام، وادفع كاش أو بالكارت أو المحفظة.",
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#FAF6F1" };

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body><LangProvider><ActiveOrders />{children}</LangProvider></body>
    </html>
  );
}
