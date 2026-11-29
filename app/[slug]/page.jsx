"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { getMenu, createOrder, quote, uuid, SITE_KEY, img, store, addActiveOrder } from "../../lib/api";
import { useLang, money, num } from "../../lib/i18n";

const SERVICE = (s) => Math.round((s * 0.02 + 3) * 100) / 100;
const EMOJI = ["🍔", "🍗", "🍟", "🥤", "🍰", "🍕", "🥗", "🌮", "🍜", "☕"];

export default function Page() {
  const { slug } = useParams();
  const { t, lang, toggle } = useLang();
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState("");
  const [cart, setCart] = useState([]);
  const [pick, setPick] = useState(null);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [active, setActive] = useState("");
  const secs = useRef({});

  useEffect(() => {
    getMenu(slug).then(setMenu).catch((e) => setError(e.status === 404 ? t("notfound") : t(e.code) !== e.code ? t(e.code) : t("err")));
    try {
      const raw = JSON.parse(store.get("menue:cart:" + slug, "[]"));
      // only keep well-formed lines so a corrupt saved cart can never crash the page
      const ok = Array.isArray(raw) ? raw.filter((l) => l && typeof l.key === "string" && typeof l.item_id === "string" && Number.isFinite(Number(l.unit)) && Number.isInteger(l.qty) && l.qty > 0 && l.qty < 100 && Array.isArray(l.mods)) : [];
      setCart(ok);
    } catch {}
  }, [slug]);
  useEffect(() => { store.set("menue:cart:" + slug, JSON.stringify(cart)); }, [cart, slug]);

  const subtotal = useMemo(() => cart.reduce((s, l) => s + l.unit * l.qty, 0), [cart]);
  const count = cart.reduce((s, l) => s + l.qty, 0);

  const jump = (id) => {
    setActive(id);
    const el = secs.current[id];
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 112, behavior: "smooth" });
  };

  const addLine = (line) => {
    setCart((c) => {
      const k = line.item_id + "|" + (line.variant_id || "") + "|" + line.mods.slice().sort().join(",") + "|" + (line.notes || "");
      const i = c.findIndex((x) => x.key === k);
      if (i >= 0) return c.map((x, j) => (j === i ? { ...x, qty: x.qty + line.qty } : x));
      return [...c, { ...line, key: k }];
    });
    setPick(null);
    setShowCart(true);
  };
  const setQty = (key, d) => setCart((c) => c.flatMap((x) => (x.key === key ? (x.qty + d > 0 ? [{ ...x, qty: x.qty + d }] : []) : [x])));

  if (error) return (
    <main className="app"><div className="topbar"><div className="in"><div className="brand"><div className="ava">{t("brand_letter")}</div><div className="nm">{t("brand")}</div></div><div style={{ flex: 1 }} /><button className="iconbtn" onClick={toggle}>{t("lang")}</button></div></div>
      <div className="pad" style={{ paddingTop: "var(--sp-6)" }}><div className="err">{error}</div><a className="btn ghost" style={{ marginTop: "var(--sp-3)" }} href="/">{t("back")}</a></div></main>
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
  const zones0 = (menu.delivery_zones || []).filter((z) => z.delivery_fee != null && !isNaN(Number(z.delivery_fee)));
  const customText = (lang === "ar" ? (r.badge_text_ar || r.badge_text_en) : (r.badge_text_en || r.badge_text_ar)) || "";
  let badge = null;
  if (customText || r.is_new) {
    const bg = /^#[0-9a-fA-F]{6}$/.test(r.badge_color || "") ? r.badge_color : null;
    let style;
    if (bg) {
      const [R, G, B] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
      style = { background: bg, color: (R * 299 + G * 587 + B * 114) / 1000 > 160 ? "#222" : "#fff" };
    }
    badge = { text: customText || t("new_badge"), style };
  }
  const cuisines = String(r.cuisine || "").split(/[,،]/).map((x) => x.trim()).filter(Boolean);
  const dMin = Number(r.delivery_time_min), dMax = Number(r.delivery_time_max);
  const hasTime = r.delivery_time_min != null && r.delivery_time_max != null && dMin > 0 && dMax >= dMin;
  const cats = (menu.categories || []).filter((c) => (c.items || []).length);

  return (
    <main className="app">
      <div className="topbar"><div className="in">
        <div className="brand">
          <div className="ava">{r.logo_url ? <img src={r.logo_url} alt="" /> : r.name.slice(0, 1)}</div>
          <div style={{ minWidth: 0 }}>
            <div className="nm">{r.name}</div>
            <div className="sub">{r.is_open_for_orders ? t("open_now") : t("closed_now")}</div>
          </div>
        </div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle}>{t("lang")}</button>
      </div></div>

      <section className="rh">
        <div className="rh-cover">{(r.cover_url || r.logo_url) ? <img src={img(r.cover_url || r.logo_url, 900)} alt="" /> : null}</div>
        <div className="rh-card">
          <div className="rh-top">
            <div className="rh-logo">{r.logo_url ? <img src={img(r.logo_url, 300)} alt="" /> : <span>{r.name.slice(0, 1)}</span>}</div>
            <div className="rh-info">
              <h1>{r.name}{badge ? <span className="rh-new" style={badge.style}>{badge.text}</span> : null}</h1>
              {cuisines.length ? <div className="rh-cuis">{cuisines.map((c) => <span key={c}>{c}</span>)}</div> : null}
              {(r.address || r.district_name || r.area_name) ? <div className="rh-addr">{[r.area_name || r.district_name, r.governorate_name, r.address].filter(Boolean).join(" · ")}</div> : null}
              <div className="rh-pills">
                <span className={"rh-badge " + (r.is_open_for_orders ? "ok" : "bad")}><i />{r.is_open_for_orders ? t("open_now") : t("closed_now")}</span>
                {r.branch_name ? <span className="rh-badge rh-branch">{r.branch_name}</span> : null}
              </div>
            </div>
          </div>
          <div className="rh-meta">
            <div className="rh-by"><span aria-hidden="true">🛵</span><b>{t("delivery_by")}</b></div>
            {hasTime ? <div className="rh-time"><span aria-hidden="true">⏱</span><b>{dMin === dMax ? dMin : dMin + "-" + dMax} {t("mins")}</b></div> : null}
            <div className="rh-fee">{zones0.length ? <>{t("fee_from")} <b>{money(Math.min(...zones0.map((z) => Number(z.delivery_fee))), t)}</b></> : <b>{t("pickup_only")}</b>}</div>
          </div>
        </div>
      </section>

      {!r.is_open_for_orders && <div className="pad" style={{ marginTop: "var(--sp-3)" }}><div className="note" role="status">⚠️ {t("closed")}</div></div>}

      {cats.length > 1 && (
        <nav className="cats"><div className="scroll">
          {cats.map((c) => (
            <button key={c.id} className={"chip" + (active === c.id ? " on" : "")} onClick={() => jump(c.id)}>{c.name}</button>
          ))}
        </div></nav>
      )}

      {cats.map((c, ci) => (
        <section key={c.id} className="section" ref={(el) => (secs.current[c.id] = el)}>
          <div className="sec-head"><h2>{c.name}</h2><span className="cnt">{c.items.length} {t("items")}</span></div>
          {c.description ? <p className="mute" style={{ marginBottom: "var(--sp-2)" }}>{c.description}</p> : null}
          {c.items.map((it, ii) => {
            const minPrice = it.pricing_mode === "variants" && it.variants?.length ? Math.min(...it.variants.map((v) => Number(v.price))) : Number(it.base_price || 0);
            const off = it.is_available === false;
            return (
              <article key={it.id} className={"item" + (off ? " off" : "")} style={off ? undefined : { cursor: "pointer" }} onClick={() => { if (!off) setPick(it); }}>
                <div className="body">
                  <h3>{it.name}</h3>
                  {it.description ? <div className="desc">{it.description}</div> : null}
                  <div className="between" style={{ marginTop: "var(--sp-2)" }}>
                    <div className="price">{it.pricing_mode === "variants" ? t("from") + " " + money(minPrice, t) : money(minPrice, t)}</div>
                    {off ? <span className="soldout">{t("sold_out")}</span> : !r.is_open_for_orders ? null : (
                      <button className="addbtn" aria-label={t("add")} disabled={!r.is_open_for_orders} onClick={(e) => { e.stopPropagation(); setPick(it); }}>+</button>
                    )}
                  </div>
                </div>
                {it.image_url ? <img className="thumb" src={img(it.image_url, 300)} alt="" loading="lazy" />
                  : <div className="thumb ph">{EMOJI[(ci + ii) % EMOJI.length]}</div>}
              </article>
            );
          })}
        </section>
      ))}

      {count > 0 && !showCart && !showCheckout && (
        <div className="fab"><button className="pill" onClick={() => setShowCart(true)}>
          <span className="count">{count}</span>
          <span className="t">{money(subtotal, t)}</span>
          <span className="go">{t("view_cart")}</span>
        </button></div>
      )}

      {pick && <ItemSheet item={pick} t={t} readOnly={!r.is_open_for_orders} onClose={() => setPick(null)} onAdd={(l) => { if (r.is_open_for_orders) addLine(l); }} />}

      {showCart && (
        <Scrim onClose={() => setShowCart(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="grab" />
            <div className="head">
              <div><h2>{t("cart")}</h2><div className="mute">{count} {t("items")}</div></div>
              <button className="close" onClick={() => setShowCart(false)}>✕</button>
            </div>
            <div className="body">
              {cart.length === 0 ? (
                <div className="center" style={{ padding: "24px 0" }}>
                  <div style={{ fontSize: 40 }}>🛒</div>
                  <p style={{ fontWeight: 800, marginTop: "var(--sp-2)" }}>{t("empty")}</p>
                  <p className="mute">{t("empty_hint")}</p>
                  <button className="btn ghost" style={{ marginTop: "var(--sp-4)" }} onClick={() => setShowCart(false)}>{t("browse")}</button>
                </div>
              ) : cart.map((l) => (
                <div key={l.key} className="line">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="nm">{l.name}</div>
                    <div className="meta">{[l.variant_name, ...(l.mod_names || [])].filter(Boolean).join(" · ")}</div>
                    {l.notes ? <div className="meta">📝 {l.notes}</div> : null}
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <div className="pr">{money(l.unit * l.qty, t)}</div>
                    <div className="qty" style={{ marginTop: "var(--sp-2)", gap: "var(--sp-2)" }}>
                      <button onClick={() => setQty(l.key, -1)}>−</button><span className="n">{l.qty}</span><button onClick={() => setQty(l.key, 1)}>+</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {cart.length > 0 && (
              <div className="foot">
                <div className="between" style={{ marginBottom: "var(--sp-3)" }}><span className="mute">{t("subtotal")}</span><b>{money(subtotal, t)}</b></div>
                <button className="btn" disabled={!r.is_open_for_orders} onClick={() => { setShowCart(false); setShowCheckout(true); }}>{t("checkout")} · {money(subtotal, t)}</button>
                <button className="btn ghost" style={{ marginTop: "var(--sp-2)", padding: "var(--sp-3)", fontSize: "var(--fs-sm)" }} onClick={() => setCart([])}>{t("clear")}</button>
              </div>
            )}
          </div>
        </Scrim>
      )}

      {showCheckout && <Checkout slug={slug} menu={menu} cart={cart} subtotal={subtotal} onClose={() => setShowCheckout(false)} t={t} lang={lang} />}
    </main>
  );
}

function Scrim({ children, onClose }) {
  return <div className="scrim" onClick={onClose}>{children}</div>;
}

function ItemSheet({ item, onClose, onAdd, t, readOnly }) {
  const variants = item.variants || [];
  const groups = item.modifier_groups || [];
  const needSize = item.pricing_mode === "variants" && variants.length > 0;
  const [vid, setVid] = useState(null);
  const [mods, setMods] = useState([]);
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const v = variants.find((x) => x.id === vid);
  const optMap = {};
  groups.forEach((g) => g.options.forEach((o) => (optMap[o.id] = o)));
  const base = needSize ? (v ? Number(v.price) : 0) : Number(item.base_price || 0);
  const unit = base + mods.reduce((s, id) => s + Number(optMap[id].price || 0), 0);
  const ready = !needSize || !!v;
  const toggleMod = (id) => setMods((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  return (
    <Scrim onClose={onClose}>
      <div className="sheet psheet" onClick={(e) => e.stopPropagation()}>
        <div className="pscroll">
          <div className="phero">
            {item.image_url ? <img src={img(item.image_url, 900)} alt="" /> : <div className="pph">🍽️</div>}
            <button className="pclose" aria-label="close" onClick={onClose}>✕</button>
          </div>
          <div className="pbody">
            <h2 className="ptitle">{item.name}</h2>
            {item.description ? <p className="pdesc">{item.description}</p> : null}
            {!needSize && <div className="pprice">{money(Number(item.base_price || 0), t)}</div>}

            {needSize && (
              <div className="pgroup">
                <div className="phead">
                  <div><div className="pname">{t("size")}</div><div className="psub">{t("choose_one")}</div></div>
                  {!readOnly && <span className={"req" + (v ? " done" : "")}>{v ? "✓" : t("required")}</span>}
                </div>
                {variants.map((x) => (
                  <button key={x.id} className={"prow" + (vid === x.id ? " on" : "")} disabled={readOnly} style={readOnly ? { cursor: "default" } : undefined} onClick={() => { if (!readOnly) setVid(x.id); }}>
                    <span className="radio2" />
                    <span className="pn">{x.name}</span>
                    <span className="pp">{money(x.price, t)}</span>
                  </button>
                ))}
              </div>
            )}

            {groups.map((g) => (
              <div key={g.id} className="pgroup">
                <div className="phead">
                  <div><div className="pname">{g.name}</div><div className="psub">{t("extras_optional")}</div></div>
                </div>
                {g.options.map((o) => (
                  <button key={o.id} className={"prow" + (mods.includes(o.id) ? " on" : "")} disabled={readOnly} style={readOnly ? { cursor: "default" } : undefined} onClick={() => { if (!readOnly) toggleMod(o.id); }}>
                    <span className="check2">{mods.includes(o.id) ? "✓" : ""}</span>
                    <span className="pn">{o.name}</span>
                    <span className="pp">{Number(o.price) > 0 ? "+" + money(o.price, t) : t("free")}</span>
                  </button>
                ))}
              </div>
            ))}

            {!readOnly && <div className="pgroup">
              {showNotes || notes ? (
                <textarea className="input" rows={2} autoFocus value={notes} maxLength={200} placeholder={t("notes_ph")} onChange={(e) => setNotes(e.target.value)} />
              ) : (
                <button className="notebtn" onClick={() => setShowNotes(true)}>
                  <span>💬 {t("special_requests")}</span><u>{t("add_note")}</u>
                </button>
              )}
            </div>}
          </div>
        </div>
        {readOnly ? <div className="pbar"><div className="phint">{t("closed")}</div></div> : <div className="pbar">
          {!ready && <div className="phint">{t("complete_choices")}</div>}
          <div className="row" style={{ gap: "var(--sp-3)" }}>
            <div className="qty big"><button onClick={() => setQty(qty + 1)}>+</button><span className="n">{qty}</span><button onClick={() => setQty(Math.max(1, qty - 1))}>−</button></div>
            <button className="btn" style={{ flex: 1 }} disabled={!ready}
              onClick={() => onAdd({ item_id: item.id, name: item.name, variant_id: vid, variant_name: v?.name, mods, mod_names: mods.map((id) => optMap[id].name), unit, qty, notes })}>
              <span>{t("add_to_cart")}</span><span>{money(unit * qty, t)}</span>
            </button>
          </div>
        </div>}
      </div>
    </Scrim>
  );
}

function Checkout({ slug, menu, cart, subtotal, onClose, t, lang }) {
  const zones = menu.delivery_zones || [];
  const methods = (menu.payment_methods && menu.payment_methods.length ? menu.payment_methods : ["cash", "card", "wallet"]);
  const ordered = ["cash", "card", "wallet"].filter((m) => methods.includes(m));
  // A restaurant with no delivery zones can only be picked up: never open the sheet on a mode that cannot work.
  const [type, setType] = useState(zones.length ? "delivery" : "pickup");
  const [pay, setPay] = useState(ordered[0] || "cash");
  const [f, setF] = useState({ customer_name: "", customer_phone: "", delivery_address: "", address_landmark: "", building_number: "", floor_number: "", apartment_number: "", customer_notes: "", coupon_code: "" });
  // the area picked on the home page becomes the delivery zone checkout charges for
  const [zone, setZone] = useState(() => {
    try {
      const p = JSON.parse(store.get("menue:place", "null"));
      const zz = p && p.area ? zones.find((x) => String(x.area_id) === String(p.area)) : null;
      return zz ? zz.id : "";
    } catch { return ""; }
  });
  const [token, setToken] = useState("");
  const [ts, setTs] = useState(SITE_KEY ? "loading" : "off"); // loading | ok | error | off
  const [tsMsg, setTsMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [applied, setApplied] = useState("");      // coupon code that the server accepted
  const [couponBusy, setCouponBusy] = useState(false);
  const [q, setQ] = useState(null);                // server quote (totals + coupon verdict)
  const [qErr, setQErr] = useState("");
  const widget = useRef(null);
  const wid = useRef(null);
  const watchdog = useRef(null);
  const key = useRef(uuid());
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const z = zones.find((x) => x.id === zone);
  const delivery = type === "delivery" && z ? Number(z.delivery_fee) : 0;
  const fee = SERVICE(subtotal);
  const localTotal = Math.round((subtotal + fee + delivery) * 100) / 100;
  const cashLabel = type === "delivery" ? t("cash_delivery") : t("cash_pickup");
  const cashDesc = type === "delivery" ? t("cash_desc") : t("cash_desc_pickup");

  const items = () => cart.map((l) => ({ menu_item_id: l.item_id, variant_id: l.variant_id || undefined, quantity: l.qty, modifier_option_ids: l.mods, item_notes: l.notes || undefined }));
  const quoteBody = (code) => {
    const b = { slug, order_type: type, items: items() };
    if (type === "delivery" && zone) b.delivery_zone_id = zone;
    if (code) b.coupon_code = code;
    return b;
  };

  // Totals always come from the server, so the coupon and the fees are the same numbers the order will use.
  useEffect(() => {
    if (type === "delivery" && !zone) { setQ(null); setQErr(""); return; }
    let live = true;
    const id = setTimeout(() => {
      quote(quoteBody(applied))
        .then((r) => { if (live) { setQ(r); setQErr(""); } })
        .catch((e) => { if (live) { setQ(null); setQErr(t(e.code) !== e.code ? t(e.code) : t("quote_failed")); } });
    }, 150);
    return () => { live = false; clearTimeout(id); };
  }, [type, zone, applied]);

  const applyCoupon = async () => {
    const code = f.coupon_code.trim();
    setErr("");
    setCouponBusy(true);
    try {
      const r = await quote(quoteBody(code));
      setQ(r); setQErr("");
      setApplied(code && r.coupon && r.coupon.ok ? code : "");
    } catch (e) {
      setQErr(t(e.code) !== e.code ? t(e.code) : t("quote_failed"));
    } finally {
      setCouponBusy(false);
    }
  };

  const renderWidget = useCallback(() => {
    const el = widget.current;
    if (!SITE_KEY || !el || !window.turnstile) return;
    clearTimeout(watchdog.current);
    setToken(""); setTs("loading"); setTsMsg("");
    try { if (wid.current != null) window.turnstile.remove(wid.current); } catch {}
    try {
      wid.current = window.turnstile.render(el, {
        sitekey: SITE_KEY,
        language: lang === "ar" ? "ar" : "en",
        callback: (tk) => { clearTimeout(watchdog.current); setToken(tk); setTs("ok"); setTsMsg(""); },
        "expired-callback": () => { setToken(""); setTs("error"); setTsMsg(t("captcha_failed")); },
        "error-callback": () => { setToken(""); setTs("error"); setTsMsg(t("captcha_failed")); return true; },
        "timeout-callback": () => { setToken(""); setTs("error"); setTsMsg(t("captcha_failed")); },
      });
    } catch {
      setTs("error"); setTsMsg(t("captcha_failed")); return;
    }
    // If the widget spins and never answers, say so instead of leaving the customer on a waiting text.
    watchdog.current = setTimeout(() => {
      setToken("");
      setTs((s) => (s === "ok" ? s : "error"));
      setTsMsg((m) => m || t("captcha_failed"));
    }, 15000);
  }, [lang]);

  useEffect(() => {
    if (!SITE_KEY) return;
    const start = () => renderWidget();
    if (window.turnstile) start();
    else {
      let s = document.getElementById("cf-ts");
      if (!s) { s = document.createElement("script"); s.id = "cf-ts"; s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; document.head.appendChild(s); }
      s.addEventListener("load", start);
      return () => s.removeEventListener("load", start);
    }
    return () => { clearTimeout(watchdog.current); try { if (wid.current != null && window.turnstile) window.turnstile.remove(wid.current); } catch {} };
  }, []);

  const serverTotal = q ? Number(q.total) : null;
  const total = serverTotal != null ? serverTotal : localTotal;
  const coupon = q && q.coupon;
  const couponChecked = f.coupon_code.trim() && !couponBusy && q && (q.coupon ? true : applied === "");

  const submitting = useRef(false);
  const submit = async () => {
    if (submitting.current) return; // double tap: only the first tap goes through
    setErr("");
    if (!f.customer_name.trim()) return setErr(t("need_name"));
    if (!/^01\d{9}$/.test(f.customer_phone)) return setErr(t("bad_phone"));
    if (type === "delivery") { if (!zone) return setErr(t("need_zone")); if (!f.delivery_address.trim()) return setErr(t("need_addr")); }
    if (SITE_KEY && !token) return setErr(ts === "error" ? (tsMsg || t("captcha_failed")) : t("captcha_wait"));
    submitting.current = true;
    setBusy(true);
    const body = {
      slug, order_type: type, payment_method: pay, customer_name: f.customer_name.trim(), customer_phone: f.customer_phone,
      customer_notes: f.customer_notes || undefined, coupon_code: applied || undefined,
      items: items(),
      return_url: location.origin + "/return",
    };
    if (type === "delivery") Object.assign(body, { delivery_zone_id: zone, delivery_address: f.delivery_address, address_landmark: f.address_landmark || undefined, building_number: f.building_number || undefined, floor_number: f.floor_number || undefined, apartment_number: f.apartment_number || undefined });
    try {
      const res = await createOrder(body, key.current, token);
      const o = res.order;
      store.set("menue:last", JSON.stringify({ id: o.id, token: o.public_token, slug }));
      addActiveOrder({ id: o.id, token: o.public_token, slug });
      store.del("menue:cart:" + slug);
      const url = res.payment && res.payment.checkout_url;
      location.href = url ? url : "/order?id=" + o.id + "&token=" + encodeURIComponent(o.public_token);
    } catch (e) {
      setErr(t(e.code) !== e.code ? t(e.code) : t("err"));
      submitting.current = false;
      setBusy(false);
      // Keep the same idempotency key when the answer never came back (network, timeout, server error):
      // the order may have been created, and retrying with the same key can never create a second one.
      if (!(e.network || (e.status && e.status >= 500))) key.current = uuid();
      if (window.turnstile) { setToken(""); renderWidget(); }
    }
  };

  return (
    <Scrim onClose={busy ? () => {} : onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className="head"><div><h2>{t("checkout")}</h2><div className="mute">{cart.reduce((s, l) => s + l.qty, 0)} {t("items")} · {money(total, t)}</div></div><button className="close" onClick={onClose} disabled={busy}>✕</button></div>
        <div className="body">
          <div className="block" style={{ marginTop: "var(--sp-1)" }}>
            <div className="lbl">{t("order_type")}</div>
            <div className="grid2">
              {zones.length > 0 && (
              <button className={"pay" + (type === "delivery" ? " on" : "")} onClick={() => setType("delivery")} style={{ margin: 0 }}>
                <span className="ico">🛵</span>
                <span style={{ textAlign: "start" }}><span className="nm" style={{ display: "block" }}>{t("delivery_t")}</span><span className="ds">{t("delivery_hint")}</span></span>
              </button>
              )}
              <button className={"pay" + (type === "pickup" ? " on" : "")} onClick={() => setType("pickup")} style={{ margin: 0 }}>
                <span className="ico">🏬</span>
                <span style={{ textAlign: "start" }}><span className="nm" style={{ display: "block" }}>{t("pickup")}</span><span className="ds">{t("pickup_hint")}</span></span>
              </button>
            </div>
          </div>

          <div className="block">
            <div className="lbl">{t("your_details")}</div>
            <div className="field" style={{ marginTop: 0 }}><label>{t("name")}</label><input className="input" value={f.customer_name} onChange={set("customer_name")} autoComplete="name" placeholder={t("name_ph")} /></div>
            <div className="field"><label>{t("phone")}</label><input className="input" value={f.customer_phone} onChange={set("customer_phone")} inputMode="numeric" maxLength={11} autoComplete="tel" dir="ltr" placeholder={t("phone_ph")} /></div>
          </div>

          {type === "delivery" && (
            <div className="block">
              <div className="lbl">{t("address_section")}</div>
              <div className="field" style={{ marginTop: 0 }}>
                <label>{t("zone")}</label>
                <select className="input" value={zone} onChange={(e) => setZone(e.target.value)}>
                  <option value="">{t("choose_zone")}</option>
                  {zones.map((x) => <option key={x.id} value={x.id}>{[x.district_name, x.zone_name].filter(Boolean).join(" · ")} · {money(x.delivery_fee, t)}</option>)}
                </select>
              </div>
              <div className="field"><label>{t("address")}</label><input className="input" value={f.delivery_address} onChange={set("delivery_address")} placeholder={t("address_ph")} /></div>
              <div className="field"><label>{t("landmark")}</label><input className="input" value={f.address_landmark} onChange={set("address_landmark")} /></div>
              <div className="grid3" style={{ marginTop: "var(--sp-3)" }}>
                <div><label style={{ fontSize: "var(--fs-sm)", fontWeight: 800, color: "#4A4038" }}>{t("building")}</label><input className="input" value={f.building_number} onChange={set("building_number")} /></div>
                <div><label style={{ fontSize: "var(--fs-sm)", fontWeight: 800, color: "#4A4038" }}>{t("floor")}</label><input className="input" value={f.floor_number} onChange={set("floor_number")} /></div>
                <div><label style={{ fontSize: "var(--fs-sm)", fontWeight: 800, color: "#4A4038" }}>{t("apt")}</label><input className="input" value={f.apartment_number} onChange={set("apartment_number")} /></div>
              </div>
            </div>
          )}

          <div className="block">
            <div className="lbl">{t("payment")}</div>
            {ordered.map((m) => (
              <button key={m} className={"pay" + (pay === m ? " on" : "")} onClick={() => setPay(m)} style={{ width: "100%" }}>
                <span className="ico">{m === "cash" ? "💵" : m === "card" ? "💳" : "📱"}</span>
                <span style={{ flex: 1, textAlign: "start" }}>
                  <span className="nm" style={{ display: "block" }}>{m === "cash" ? cashLabel : t(m)}</span>
                  <span className="ds">{m === "cash" ? cashDesc : t(m + "_desc")}</span>
                </span>
                <span className="radio" />
              </button>
            ))}
          </div>

          <div className="block">
            <div className="lbl">{t("coupon")}</div>
            <div style={{ display: "flex", gap: "var(--sp-2)" }}>
              <input className="input" style={{ flex: 1 }} value={f.coupon_code} dir="ltr" placeholder={t("coupon_ph")}
                onChange={(e) => { setF({ ...f, coupon_code: e.target.value }); if (!e.target.value.trim()) setApplied(""); }}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }} />
              <button className="btn ghost" style={{ width: "auto", padding: "0 16px" }} disabled={couponBusy} onClick={applyCoupon}>
                {couponBusy ? t("coupon_checking") : t("coupon_apply")}
              </button>
            </div>
            {!f.coupon_code.trim() && <div className="mute" style={{ fontSize: "var(--fs-xs)", marginTop: "var(--sp-2)" }}>{t("coupon_hint")}</div>}
            {couponBusy && <div className="mute" style={{ fontSize: "var(--fs-xs)", marginTop: "var(--sp-2)" }}>{t("coupon_checking")}</div>}
            {couponChecked && coupon && coupon.ok && (
              <div style={{ marginTop: "var(--sp-2)", color: "#1B7F3B", fontWeight: 700 }}>✅ {t("coupon_ok")} {money(coupon.discount, t)}</div>
            )}
            {couponChecked && coupon && !coupon.ok && (
              <div className="err" style={{ marginTop: "var(--sp-2)" }}>❌ {t(coupon.error) !== coupon.error ? t(coupon.error) : t("INVALID_COUPON")}</div>
            )}
            {qErr && <div className="err" style={{ marginTop: "var(--sp-2)" }}>{qErr}</div>}
            <div className="lbl" style={{ marginTop: "var(--sp-3)" }}>{t("notes_order")}</div>
            <textarea className="input" rows={2} value={f.customer_notes} onChange={set("customer_notes")} placeholder={t("notes_order_ph")} />
          </div>

          <div className="sum">
            <div className="r"><span>{t("subtotal")}</span><span>{money(q ? q.subtotal : subtotal, t)}</span></div>
            <div className="r"><span>{t("service_fee")}</span><span>{money(q ? q.service_fee : fee, t)}</span></div>
            {type === "delivery" && <div className="r"><span>{t("delivery")}</span><span>{q ? money(q.delivery_fee, t) : z ? money(delivery, t) : "—"}</span></div>}
            {q && Number(q.discount) > 0 && <div className="r" style={{ color: "#1B7F3B", fontWeight: 800 }}><span>{t("discount")}</span><span>− {money(q.discount, t)}</span></div>}
            <div className="r total"><span>{t("total")}</span><span>{money(total, t)}</span></div>
            {pay === "cash" && <div className="note" style={{ marginTop: "var(--sp-2)" }}>💵 {cashLabel} — {cashDesc}</div>}
          </div>

          <div ref={widget} style={{ marginTop: "var(--sp-3)" }} />
          {SITE_KEY && ts === "loading" && <div className="mute" style={{ fontSize: "var(--fs-xs)", marginTop: "var(--sp-2)" }}>{t("captcha_wait")}</div>}
          {SITE_KEY && ts === "error" && (
            <div className="err" style={{ marginTop: "var(--sp-2)", display: "flex", gap: "var(--sp-3)", alignItems: "center", justifyContent: "space-between" }}>
              <span>{tsMsg || t("captcha_failed")}</span>
              <button className="btn ghost" style={{ width: "auto", padding: "6px 14px", flex: "0 0 auto" }} onClick={renderWidget}>{t("retry")}</button>
            </div>
          )}
          {err && <div className="err">{err}</div>}
          <button className="btn" style={{ marginTop: "var(--sp-3)" }} disabled={busy} onClick={submit}>
            {busy ? t("working") : pay === "cash" ? t("place") + " · " + money(total, t) : t("place_pay") + " · " + money(total, t)}
          </button>
          <p className="mute center" style={{ marginTop: "var(--sp-2)", fontSize: "var(--fs-xs)" }}>🔒 {t("secure")}</p>
        </div>
      </div>
    </Scrim>
  );
}
