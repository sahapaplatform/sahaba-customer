"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { deviceOrders, isFinished } from "../lib/api";
import { useLang } from "../lib/i18n";

// Floating "طلباتي" button: opens the orders this device placed. The badge counts orders still on
// their way; it pulses while a status change is waiting for the customer to see it (same signal the
// top order bar uses). Renders nothing when the device has no orders, and hides on the orders pages.
export default function MyOrdersButton() {
  const path = usePathname();
  const { t } = useLang();
  const [total, setTotal] = useState(0);
  const [active, setActive] = useState(0);
  const [alert, setAlert] = useState(false);

  useEffect(() => {
    const read = () => {
      const list = deviceOrders();
      setTotal(list.length);
      setActive(list.filter((x) => !isFinished(x.st)).length);
      try { setAlert(Object.keys(JSON.parse(localStorage.getItem("menue:unack") || "{}")).length > 0); } catch { setAlert(false); }
    };
    read();
    const iv = setInterval(read, 4000);
    const vis = () => { if (!document.hidden) read(); };
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("focus", read);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); window.removeEventListener("focus", read); };
  }, []);

  if (path === "/orders" || path === "/order" || !total) return null;
  return (
    <Link href="/orders" className={"mobtn" + (alert ? " mo-alert" : "")} data-testid="my-orders" data-alert={alert ? "1" : "0"}>
      <span aria-hidden="true">🧾</span>
      <span>{t("my_orders")}</span>
      {active > 0 && <span className="bdg" data-testid="my-orders-badge">{active}</span>}
    </Link>
  );
}
