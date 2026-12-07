"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getOrder, deviceOrders, upsertDeviceOrder, isFinished, flagStatusChanges, unseenOrders } from "../../core/lib/api";
import { useLang } from "../../core/lib/i18n";

// Floating "طلباتي" button: the single entry to the orders this device placed. The badge counts
// orders still on their way. While any of them is on this page it checks their status every 12s;
// when one changes the button pulses (with a buzz and a blinking tab title) until the customer
// opens طلباتي or the order. Renders nothing when the device has no orders.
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
      setAlert(unseenOrders().length > 0);
    };
    const poll = async () => {
      if (document.hidden) return;
      const live = deviceOrders().filter((x) => !isFinished(x.st));
      await Promise.all(live.map(async (a) => {
        try {
          const d = await getOrder(a.id, a.token);
          const o = d && d.order;
          if (o) upsertDeviceOrder({ id: a.id, token: a.token, slug: a.slug, st: o.status, n: o.order_number, total: o.total, type: o.order_type });
        } catch (e) { /* network error or gone: keep the last known state */ }
      }));
      const changed = flagStatusChanges();
      if (changed.length) { try { if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 500]); } catch (e) {} }
      read();
    };
    read();
    poll();
    const iv = setInterval(poll, 30000);
    const quick = setInterval(read, 4000);
    const vis = () => { if (!document.hidden) poll(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(iv); clearInterval(quick); document.removeEventListener("visibilitychange", vis); };
  }, []);

  // blinking tab title while a status change is waiting to be seen
  useEffect(() => {
    if (!alert) return;
    const orig = document.title;
    let on = false;
    const timer = setInterval(() => { on = !on; document.title = on ? "🔔 " + t("my_orders") : orig; }, 1000);
    return () => { clearInterval(timer); document.title = orig; };
  }, [alert, t]);

  if (path === "/orders" || path === "/order" || !total) return null;
  return (
    <Link href="/orders" className={"mobtn" + (alert ? " mo-alert" : "")} data-testid="my-orders" data-alert={alert ? "1" : "0"}>
      <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5z" />
        <path d="M9.5 8.5h5" />
        <path d="M9.5 12.5h5" />
      </svg>
      <span>{t("my_orders")}</span>
      {active > 0 && <span className="bdg" data-testid="my-orders-badge">{active}</span>}
    </Link>
  );
}
