"use client";
import { nameParts } from "../../core/lib/nameparts";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getMenu, peek, store, tab } from "../../core/lib/api";
import { useLang, money } from "../../core/lib/i18n";
import { discHighlight } from "../../core/lib/price";
import RestaurantHeader from "../../features/store/RestaurantHeader";
import CategoryNav from "../../features/store/CategoryNav";
import CouponStrip from "../../features/store/CouponStrip";
import MenuItemCard from "../../features/store/MenuItemCard";
import ItemSheet from "../../features/store/ItemSheet";
import Sheet from "../../components/ui/Sheet";
import CartSheet from "../../features/cart/CartSheet";
import CheckoutSheet from "../../features/checkout/CheckoutSheet";
import MyOrdersButton from "../../features/orders/MyOrdersButton";
import InstallButton from "../../features/pwa/InstallButton";
import { getPoint, gpsPosition, savePoint } from "../../core/lib/point";
import useCart, { OWNER_KEY } from "../../features/cart/useCart";
import { minOrder } from "../../core/lib/card";

const EMOJI = ["🍔", "🍗", "🍟", "🥤", "🍰", "🍕", "🥗", "🌮", "🍜", "☕"];

export default function Page() {
  const { slug } = useParams();
  const { t, lang, toggle } = useLang();
  const [menu, setMenu] = useState(null);
  const [point, setPointState] = useState(null);   // customer location (GPS or the pin he moved), shared with the checkout
  const [pointReady, setPointReady] = useState(false);
  const [error, setError] = useState("");
  const [pick, setPick] = useState(null);
  // سلة من مطعم واحد: لو فيه سلة محفوظة من مطعم تاني والعميل بيضيف من هنا، بنسأله الأول
  const [switchReq, setSwitchReq] = useState(null);
  // صنف خلص وهو في السلة: بنشيله ونقول للعميل، بدل ما يوصله رفض من الخادم وقت الطلب
  const [soldOut, setSoldOut] = useState("");
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const draftKey = "menue:checkout:" + slug;
  // Every open sheet (item details, cart, checkout) is ONE step in the browser's history: the back
  // button closes the sheet and stays on the restaurant, it never walks the customer out of the
  // menu or through the sheets he passed by. Switching between sheets keeps the same step.
  const sheetOpen = !!pick || showCart || showCheckout || !!switchReq;
  const sheetPushed = useRef(false);
  // Closes the sheets without touching history: this is what the back button itself lands on.
  // What the customer typed stays in the draft for next time.
  const closeSheets = useCallback(() => {
    setPick(null); setShowCart(false); setShowCheckout(false); setSwitchReq(null);
    try { const d = JSON.parse(tab.get(draftKey, "null")); if (d && typeof d === "object") { d.open = ""; tab.set(draftKey, JSON.stringify(d)); } } catch {}
  }, [draftKey]);
  // The customer closed the sheet himself (✕ or the area around it): drop our history step too,
  // so the next back press is a real page back and not a dead one.
  const dismissSheets = useCallback(() => {
    if (sheetPushed.current) { try { history.back(); return; } catch {} }
    closeSheets();
  }, [closeSheets]);
  useEffect(() => {
    if (sheetOpen && !sheetPushed.current) { sheetPushed.current = true; try { history.pushState({ menueSheet: 1 }, "", location.href); } catch {} }
  }, [sheetOpen]);
  useEffect(() => {
    const onPop = () => { if (sheetPushed.current) { sheetPushed.current = false; closeSheets(); } };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [closeSheets]);
  const [active, setActive] = useState("");
  const secs = useRef({});

  // the customer's point: the saved one, else ask the browser once (the menu page can be opened by a direct link)
  useEffect(() => {
    let live = true;
    const saved = getPoint();
    if (saved) {
      setPointState(saved); setPointReady(true);
      // a GPS point can be days old (direct link): refresh it quietly. A pin the customer dragged is never touched.
      if (saved.src === "gps") gpsPosition().then((g) => { if (live && g) { const v = savePoint({ ...g, src: "gps" }); if (v) setPointState((cur) => (cur && Math.abs(cur.lat - v.lat) < 1e-4 && Math.abs(cur.lng - v.lng) < 1e-4 ? cur : v)); } });
      return () => { live = false; };
    }
    gpsPosition().then((g) => { if (!live) return; if (g) setPointState(savePoint({ ...g, src: "gps" })); setPointReady(true); });
    return () => { live = false; };
  }, []);
  const setPoint = useCallback((p) => { const v = savePoint(p); if (v) setPointState(v); }, []);

  // The menu is live: the admin can change a price, an item or the opening state at any moment, so it is
  // re-read when the page opens, the instant the tab comes back into view, and every few seconds on screen.
  useEffect(() => {
    if (!pointReady) return;
    let alive = true;
    let shown = false;
    const hit = peek("menu:" + slug, 5000);
    if (hit) { shown = true; setMenu(hit); }
    const load = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      getMenu(slug, point)
        .then((v) => { if (alive) { shown = true; setMenu(v); setError(""); } })
        .catch((e) => { if (alive && !shown) setError(e.status === 404 ? t("notfound") : t(e.code) !== e.code ? t(e.code) : t("err")); });
    };
    load();
    const iv = setInterval(load, 20000);
    const wake = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("pageshow", wake);
    return () => {
      alive = false;
      clearInterval(iv);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
      window.removeEventListener("pageshow", wake);
    };
  }, [slug, pointReady, point && point.lat, point && point.lng]);
  // السلة (الحالة والحفظ والتحقق من المنيو) جاية من hook لوحده — features/cart/useCart.js
  const { cart, setCart, count, subtotal, addLine, quickInc, quickDec, setQty } =
    useCart({ slug, menu, t, onAdded: dismissSheets, onPick: setPick, onSwitch: setSwitchReq, onSoldOut: setSoldOut });
  useEffect(() => {
    try {
      // the page was refreshed (or reopened) in the middle of the cart or the checkout: bring the
      // same sheet back with what was typed, instead of dropping the customer on the bare menu
      const d = JSON.parse(tab.get("menue:checkout:" + slug, "null"));
      const saved = JSON.parse(store.get("menue:cart:" + slug, "[]"));
      const has = Array.isArray(saved) && saved.length > 0;
      if (has && d && d.open === "checkout") setShowCheckout(true);
      else if (has && d && d.open === "cart") setShowCart(true);
    } catch {}
  }, [slug]);
  // remember which sheet is open for this tab, so a refresh reopens the same one (see above)
  const draftWrote = useRef(false);
  useEffect(() => {
    if (!draftWrote.current) { draftWrote.current = true; return; }
    try {
      const d = JSON.parse(tab.get(draftKey, "null"));
      const cur = d && typeof d === "object" ? d : {};
      const next = showCheckout ? "checkout" : showCart ? "cart" : "";
      if ((cur.open || "") !== next) tab.set(draftKey, JSON.stringify({ ...cur, open: next }));
    } catch {}
  }, [showCart, showCheckout, draftKey]);
  // Coming back to the restaurant (from the order page, or after a sheet closed) remounts this page
  // and starts it at the top: put the customer back where he was reading.
  const yKey = "menue:menuY:" + slug;
  useEffect(() => {
    let tm = 0, last = -1;
    const save = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        const y = window.scrollY;
        if (y === last) return;
        last = y;
        try { sessionStorage.setItem(yKey, String(y)); } catch {}
      }, 150);
    };
    window.addEventListener("scroll", save, { passive: true });
    return () => { window.removeEventListener("scroll", save); clearTimeout(tm); };
  }, [yKey]);
  const yRestored = useRef(null);
  useEffect(() => {
    if (!menu || yRestored.current === slug) return;
    yRestored.current = slug;
    try {
      const y = Number(sessionStorage.getItem(yKey) || 0);
      if (y > 0) requestAnimationFrame(() => window.scrollTo(0, y));
    } catch {}
  }, [menu, slug, yKey]);

  // the new-price highlight follows the discount badge color (background only, numbers stay as they are)
  const hl = discHighlight(menu && menu.restaurant && menu.restaurant.discount);
  useEffect(() => {
    const el = document.documentElement;
    if (hl) el.style.setProperty("--disc-hl", hl); else el.style.removeProperty("--disc-hl");
    return () => el.style.removeProperty("--disc-hl");
  }, [hl]);

  // bottom edge of the sticky header + chip bar: sections are measured against it
  const stickyBottom = () => { const n = document.querySelector(".cats"); return n ? n.getBoundingClientRect().bottom : 112; };
  const lockUntil = useRef(0);
  const jump = (id) => {
    setActive(id);
    lockUntil.current = Date.now() + 900;
    const el = secs.current[id];
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - stickyBottom() + 1, behavior: "smooth" });
  };

  // scroll-spy: highlight the chip of the section under the sticky bar
  useEffect(() => {
    if (!menu) return;
    const ids = (menu.categories || []).filter((c) => (c.items || []).length).map((c) => c.id);
    if (ids.length < 2) return;
    let raf = 0;
    const calc = () => {
      raf = 0;
      if (Date.now() < lockUntil.current) return;
      const line = stickyBottom() + 8;
      let cur = ids[0];
      for (const id of ids) { const el = secs.current[id]; if (el && el.getBoundingClientRect().top <= line) cur = id; }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = ids[ids.length - 1];
      setActive((a) => (a === cur ? a : cur));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    calc();
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, [menu]);

  if (error) return (
    <main className="app"><div className="topbar"><div className="in"><div className="brand"><div className="ava">{t("brand_letter")}</div><div className="nm">{t("brand")}</div></div><div style={{ flex: 1 }} /><button className="iconbtn" onClick={toggle}>{t("lang")}</button></div></div>
      <div className="pad" style={{ paddingTop: "var(--sp-6)" }}><div className="err">{error}</div><Link className="btn ghost" style={{ marginTop: "var(--sp-3)" }} href="/">{t("back")}</Link></div></main>
  );
  if (!menu) return (
    <main className="app"><div className="pad" style={{ paddingTop: "var(--sp-5)" }}>
      <div className="skel" style={{ height: 132, borderRadius: 22 }} />
      <div className="skel" style={{ marginTop: "var(--sp-4)", width: "50%" }} />
      <div className="skel" style={{ marginTop: "var(--sp-3)", height: 92, borderRadius: 18 }} />
      <div className="skel" style={{ marginTop: "var(--sp-3)", height: 92, borderRadius: 18 }} />
    </div></main>
  );

  const r = menu.restaurant;
  // صور الأصناف لعرضها في السلة
  const imgs = {};
  (menu.categories || []).forEach((c) => (c.items || []).forEach((i) => { if (i.image_url) imgs[i.id] = i.image_url; }));
  const cats = (menu.categories || []).filter((c) => (c.items || []).length);

  return (
    <main className="app">
      {soldOut ? (
        <div className="soldoutbar" role="status">
          <span>{soldOut}</span>
          <button type="button" aria-label="close" onClick={() => setSoldOut("")}>✕</button>
        </div>
      ) : null}
      <div className="topbar"><div className="in">
        <div className="brand">
          <div className="ava">{r.logo_url ? <img src={r.logo_url} alt="" /> : r.name.slice(0, 1)}</div>
          <div style={{ minWidth: 0 }}>
            <div className="nm nm-disp">{nameParts(r.name).map((x, i) => <span key={i}>{i > 0 ? " &\u00A0" : null}<bdi>{x}</bdi></span>)}</div>
            <div className="sub">{r.is_open_for_orders ? t("open_now") : t("closed_now")}</div>
          </div>
        </div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle}>{t("lang")}</button>
      </div></div>

      <RestaurantHeader r={r} delivery={menu.delivery} t={t} lang={lang} />

      {!r.is_open_for_orders && <div className="pad" style={{ marginTop: "var(--sp-3)" }}><div className="note" role="status">⚠️ {t("closed")}</div></div>}

      <CouponStrip r={r} lang={lang} t={t} />

      {cats.length > 1 && <CategoryNav cats={cats} active={active} onJump={jump} t={t} />}

      {cats.map((c, ci) => (
        <section key={c.id} className="section" ref={(el) => (secs.current[c.id] = el)}>
          <div className="sec-head"><h2>{c.name}</h2><span className="cnt">{c.items.length} {t("items")}</span></div>
          {c.description ? <p className="mute" style={{ marginBottom: "var(--sp-2)" }}>{c.description}</p> : null}
          {c.items.map((it, ii) => (
            <MenuItemCard key={it.id} it={it} emoji={EMOJI[(ci + ii) % EMOJI.length]} isOpen={r.is_open_for_orders} t={t} qty={cart.filter((l) => l.item_id === it.id).reduce((n, l) => n + l.qty, 0)} onPick={setPick} onInc={quickInc} onDec={quickDec} />
          ))}
        </section>
      ))}

      {!showCart && !showCheckout && (
        <div className="fab">
          <MyOrdersButton />
          {count === 0 && <InstallButton />}
          {count > 0 && (
            <button className="pill" onClick={() => setShowCart(true)}>
              <span className="count">{count}</span>
              <span className="t">{money(subtotal, t)}</span>
              <span className="go">{t("view_cart")}</span>
            </button>
          )}
        </div>
      )}

      {pick && <ItemSheet item={pick} t={t} readOnly={!r.is_open_for_orders || pick.is_available === false} onClose={dismissSheets} onAdd={(l) => { if (r.is_open_for_orders) addLine(l); }} />}
      {switchReq && (
        <Sheet
          onClose={dismissSheets}
          left={<div><h2>{t("cart_other_t")}</h2></div>}
          footStyle={{ display: "flex", gap: "var(--sp-3)" }}
          foot={<>
            <button className="btn" style={{ flex: 1 }} onClick={() => { try { store.del("menue:cart:" + switchReq.owner.slug); store.del(OWNER_KEY); } catch {} const run = switchReq.run; setSwitchReq(null); run(); }}>{t("cart_other_yes")}</button>
            <button className="btn ghost" style={{ flex: 1 }} onClick={dismissSheets}>{t("cart_other_no")}</button>
          </>}
        >
          <p style={{ margin: 0 }}>{switchReq.owner.name ? (<>{t("cart_other_from")} <b>{switchReq.owner.name}</b>. </>) : null}{t("cart_other_s")}</p>
        </Sheet>
      )}

      {showCart && (
        <CartSheet imgs={imgs}
          cart={cart} count={count} subtotal={subtotal} min={minOrder(r)} t={t}
          checkoutDisabled={!r.is_open_for_orders}
          onClose={dismissSheets}
          onQty={setQty}
          onClear={() => { setCart([]); try { tab.del(draftKey); } catch {} }}
          onCheckout={() => { setShowCart(false); setShowCheckout(true); }}
        />
      )}

      {showCheckout && <CheckoutSheet slug={slug} menu={menu} cart={cart} subtotal={subtotal} point={point} onPoint={setPoint} onClose={dismissSheets} t={t} lang={lang} />}
    </main>
  );
}
