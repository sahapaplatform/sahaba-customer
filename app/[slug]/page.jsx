"use client";
import { nameParts } from "../../lib/nameparts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getMenu, peek, store, tab } from "../../lib/api";
import { useLang, money } from "../../lib/i18n";
import { discHighlight } from "../../lib/price";
import RestaurantHeader from "../../components/menu/RestaurantHeader";
import CategoryNav from "../../components/menu/CategoryNav";
import CouponStrip from "../../components/menu/CouponStrip";
import MenuItemCard from "../../components/menu/MenuItemCard";
import ItemSheet from "../../components/menu/ItemSheet";
import Scrim from "../../components/menu/Scrim";
import CartSheet from "../../components/menu/CartSheet";
import CheckoutSheet from "../../components/menu/CheckoutSheet";
import MyOrdersButton from "../../components/MyOrdersButton";
import InstallButton from "../../components/pwa/InstallButton";
import { getPoint, gpsPosition, savePoint } from "../../lib/point";
import { eff, lineUnit } from "../../lib/price";
import { minOrder } from "../../lib/card";

const EMOJI = ["🍔", "🍗", "🍟", "🥤", "🍰", "🍕", "🥗", "🌮", "🍜", "☕"];

export default function Page() {
  const { slug } = useParams();
  const { t, lang, toggle } = useLang();
  const [menu, setMenu] = useState(null);
  const [point, setPointState] = useState(null);   // customer location (GPS or the pin he moved), shared with the checkout
  const [pointReady, setPointReady] = useState(false);
  const [error, setError] = useState("");
  const [cart, setCart] = useState([]);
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
  useEffect(() => {
    try {
      const raw = JSON.parse(store.get("menue:cart:" + slug, "[]"));
      // only keep well-formed lines so a corrupt saved cart can never crash the page
      const ok = Array.isArray(raw) ? raw.filter((l) => l && typeof l.key === "string" && typeof l.item_id === "string" && Number.isFinite(Number(l.unit)) && Number.isInteger(l.qty) && l.qty > 0 && l.qty < 100 && Array.isArray(l.mods)) : [];
      setCart(ok);
      // the page was refreshed (or reopened) in the middle of the cart or the checkout: bring the
      // same sheet back with what was typed, instead of dropping the customer on the bare menu
      const d = JSON.parse(tab.get("menue:checkout:" + slug, "null"));
      if (ok.length && d && d.open === "checkout") setShowCheckout(true);
      else if (ok.length && d && d.open === "cart") setShowCart(true);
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
  // السلة بتتخزن لكل مطعم لوحده، و"menue:cartOwner" بيفتكر مين صاحب السلة المليانة دلوقتي
  const OWNER_KEY = "menue:cartOwner";
  useEffect(() => {
    store.set("menue:cart:" + slug, JSON.stringify(cart));
    try {
      const o = JSON.parse(store.get(OWNER_KEY, "null"));
      if (cart.length) store.set(OWNER_KEY, JSON.stringify({ slug, name: (menu && menu.restaurant && menu.restaurant.name) || (o && o.slug === slug && o.name) || "" }));
      else if (o && o.slug === slug) store.del(OWNER_KEY);
    } catch {}
  }, [cart, slug, menu]);
  // صاحب السلة الحالية لو كان مطعم تاني وسلته لسه فيها حاجات. لو المؤشر مش موجود
  // (سلة من قبل الخاصية دي) أو باظ، بندوّر على أي سلة مليانة من مطعم تاني في التخزين.
  const otherCart = () => {
    try {
      const has = (s2) => { try { const c = JSON.parse(store.get("menue:cart:" + s2, "[]")); return Array.isArray(c) && c.length > 0; } catch { return false; } };
      let o = null;
      try { o = JSON.parse(store.get(OWNER_KEY, "null")); } catch {}
      if (o && o.slug && o.slug !== slug && has(o.slug)) return o;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith("menue:cart:") || k === OWNER_KEY) continue;
        const s2 = k.slice("menue:cart:".length);
        if (!s2 || s2 === slug) continue;
        if (has(s2)) return { slug: s2, name: (o && o.slug === s2 && o.name) || "" };
      }
      return null;
    } catch { return null; }
  };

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

  // keep the cart estimate in step with the live menu (a discount added or removed changes the unit price)
  useEffect(() => {
    if (!menu) return;
    setCart((c) => {
      let changed = false;
      // الصنف اللي بقى غير متاح (أو اتشال من المنيو) بيتشال من السلة، والعميل بيشوف سبب واضح
      const kept = c.filter((l) => { const ok = availOf(l.item_id); if (!ok) { changed = true; setSoldOut(t("item_unavailable")); } return ok; });
      const next = kept.map((l) => { const u = lineUnit(menu, l); if (u != null && Math.abs(u - l.unit) > 0.001) { changed = true; return { ...l, unit: u }; } return l; });
      return changed ? next : c;
    });
  }, [menu]);
  const subtotal = useMemo(() => cart.reduce((s, l) => s + l.unit * l.qty, 0), [cart]);
  const count = cart.reduce((s, l) => s + l.qty, 0);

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

  // توفر الصنف من المنيو الحي: الصنف المقفول مايتضافش للسلة من أي مسار (كارت، شيت، أو سلة قديمة)
  const availOf = (itemId) => {
    for (const c of (menu && menu.categories) || []) for (const i of c.items || []) if (i.id === itemId) return i.is_available !== false;
    return false;
  };
  const addLine = (line) => {
    if (!availOf(line.item_id)) { setSoldOut(t("item_unavailable")); return; }
    if (cart.length === 0) { const o = otherCart(); if (o) { setSwitchReq({ owner: o, run: () => addLine(line) }); return; } }
    setCart((c) => {
      const k = line.item_id + "|" + (line.variant_id || "") + "|" + line.mods.slice().sort().join(",") + "|" + (line.notes || "");
      const i = c.findIndex((x) => x.key === k);
      if (i >= 0) return c.map((x, j) => (j === i ? { ...x, qty: x.qty + line.qty } : x));
      return [...c, { ...line, key: k }];
    });
    dismissSheets(); // the item sheet closes with its own history step
  };
  const hasOptions = (it) => (it.pricing_mode === "variants" && (it.variants || []).length > 0) || (it.modifier_groups || []).length > 0;
  // card stepper: simple items add straight to the cart; items with sizes/extras go through the detail sheet.
  // returns true when the stepper should open (a line was added), false when the sheet opened instead.
  const quickInc = (it, firstTap) => {
    if (it.is_available === false) { setSoldOut(t("item_unavailable")); return false; }
    if (hasOptions(it)) {
      const last = cart.filter((l) => l.item_id === it.id).slice(-1)[0];
      if (last && !firstTap) { setCart((c) => c.map((x) => (x.key === last.key ? { ...x, qty: x.qty + 1 } : x))); return true; }
      setPick(it);
      return false;
    }
    if (cart.length === 0) { const o = otherCart(); if (o) { setSwitchReq({ owner: o, run: () => quickInc(it, firstTap) }); return false; } }
    const line = { item_id: it.id, name: it.name, variant_id: null, mods: [], mod_names: [], unit: eff(it.base_price, it.sale_price), qty: 1, notes: "" };
    const k = it.id + "|||";
    setCart((c) => (c.some((x) => x.key === k) ? c.map((x) => (x.key === k ? { ...x, qty: x.qty + 1 } : x)) : [...c, { ...line, key: k }]));
    return true;
  };
  const quickDec = (it) => { const last = cart.filter((l) => l.item_id === it.id).slice(-1)[0]; if (last) setQty(last.key, -1); };
  const setQty = (key, d) => setCart((c) => c.flatMap((x) => (x.key === key ? (x.qty + d > 0 ? [{ ...x, qty: x.qty + d }] : []) : [x])));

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
        <Scrim onClose={dismissSheets}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="grab" />
            <div className="head">
              <div><h2>{t("cart_other_t")}</h2></div>
              <button className="close" onClick={dismissSheets}>✕</button>
            </div>
            <div className="body">
              <p style={{ margin: 0 }}>{switchReq.owner.name ? (<>{t("cart_other_from")} <b>{switchReq.owner.name}</b>. </>) : null}{t("cart_other_s")}</p>
            </div>
            <div className="foot" style={{ display: "flex", gap: "var(--sp-3)" }}>
              <button className="btn" style={{ flex: 1 }} onClick={() => { try { store.del("menue:cart:" + switchReq.owner.slug); store.del(OWNER_KEY); } catch {} const run = switchReq.run; setSwitchReq(null); run(); }}>{t("cart_other_yes")}</button>
              <button className="btn ghost" style={{ flex: 1 }} onClick={dismissSheets}>{t("cart_other_no")}</button>
            </div>
          </div>
        </Scrim>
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
