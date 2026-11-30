"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createOrder, quote, uuid, SITE_KEY, store, tab, addActiveOrder, getProfile, saveProfile } from "../../lib/api";
import { money } from "../../lib/i18n";
import Scrim from "./Scrim";
import PayScreen from "../PayScreen";

const SERVICE = (s) => Math.round((s * 0.02 + 3) * 100) / 100;

// Checkout sheet: order type, customer details, address, payment, coupon and totals.
// Totals always come from the server quote, so they match what the order will use.
export default function CheckoutSheet({ slug, menu, cart, subtotal, onClose, t, lang }) {
  const zones = menu.delivery_zones || [];
  const methods = (menu.payment_methods && menu.payment_methods.length ? menu.payment_methods : ["cash", "card", "wallet"]);
  const ordered = ["cash", "card", "wallet"].filter((m) => methods.includes(m));
  // What the customer already typed is kept for this tab, so a refresh or coming back to the page
  // reopens the checkout with the same name, phone, address, payment choice and coupon.
  const draftKey = "menue:checkout:" + slug;
  const draft = (() => { try { const d = JSON.parse(tab.get(draftKey, "null")); return d && typeof d === "object" ? d : {}; } catch { return {}; } })();
  // The saved details from the last order on this device: they prefill anything the current tab has
  // not typed yet. What was typed in this tab (the draft) always wins, even an emptied field.
  const profile = getProfile();
  const FIELDS = { customer_name: "", customer_phone: "", delivery_address: "", address_landmark: "", building_number: "", floor_number: "", apartment_number: "", customer_notes: "", coupon_code: "" };
  const PROFILE_FIELDS = ["customer_name", "customer_phone", "delivery_address", "address_landmark", "building_number", "floor_number", "apartment_number"];
  // A restaurant with no delivery zones can only be picked up: never open the sheet on a mode that cannot work.
  const [type, setType] = useState(() => {
    if (draft.type === "pickup" || draft.type === "delivery") return draft.type === "delivery" && !zones.length ? "pickup" : draft.type;
    if (!zones.length) return "pickup";
    return profile.type === "pickup" ? "pickup" : "delivery";
  });
  const [pay, setPay] = useState(ordered.includes(draft.pay) ? draft.pay : ordered.includes(profile.pay) ? profile.pay : ordered[0] || "cash");
  const [f, setF] = useState(() => {
    const d = draft.f && typeof draft.f === "object" ? draft.f : {};
    const out = { ...FIELDS };
    Object.keys(FIELDS).forEach((k) => {
      if (typeof d[k] === "string") out[k] = d[k];
      else if (PROFILE_FIELDS.includes(k) && typeof profile[k] === "string") out[k] = profile[k];
    });
    return out;
  });
  // المكان اللي العميل اختاره على الرئيسية: التحديد التلقائي بيحدد المحافظة بس، والمنطقة
  // لو ضيّق بنفسه. بنعرض له مناطق التوصيل اللي في محافظته، ولو المطعم مالوش منطقة مسجلة
  // فيها بنعرض كل مناطقه بدل ما القايمة تفضل فاضية.
  const saved = (() => { try { return JSON.parse(store.get("menue:place", "null")) || {}; } catch { return {}; } })();
  const mine = zones.filter((x) =>
    saved.area ? String(x.area_id) === String(saved.area)
      : saved.gov ? String(x.governorate_id) === String(saved.gov) : true
  );
  const zoneList = mine.length ? mine : zones;
  // المنطقة اللي اتحددت على الرئيسية هي منطقة التوصيل اللي الشيك أوت بيحسب عليها
  const [zone, setZone] = useState(() => {
    if (draft.zone && zones.some((x) => x.id === draft.zone)) return draft.zone;
    // the zone from the last order: same restaurant keeps the id, another restaurant matches by name
    if (profile.zone_id && zones.some((x) => x.id === profile.zone_id)) return profile.zone_id;
    if (profile.zone_name || profile.area_name) {
      const m = zones.find((x) => (!profile.zone_name || x.zone_name === profile.zone_name) && (!profile.area_name || x.area_name === profile.area_name));
      if (m) return m.id;
    }
    const zz = saved.area ? zones.find((x) => String(x.area_id) === String(saved.area)) : null;
    return zz ? zz.id : "";
  });
  const [token, setToken] = useState("");
  const [ts, setTs] = useState(SITE_KEY ? "loading" : "off"); // loading | ok | error | off
  const [tsMsg, setTsMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [go, setGo] = useState(false);              // handing the customer over to the payment page
  useEffect(() => { const back = (e) => { if (e.persisted) { setGo(false); setBusy(false); submitting.current = false; } }; window.addEventListener("pageshow", back); return () => window.removeEventListener("pageshow", back); }, []);
  const [err, setErr] = useState("");
  const [applied, setApplied] = useState(typeof draft.applied === "string" ? draft.applied : ""); // coupon code that the server accepted
  const [couponBusy, setCouponBusy] = useState(false);
  const [q, setQ] = useState(null);                // server quote (totals + coupon verdict)
  const [qErr, setQErr] = useState("");
  const widget = useRef(null);
  const wid = useRef(null);
  const watchdog = useRef(null);
  const key = useRef(uuid());
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  // keep the draft for this tab: a refresh, or a back from the payment page, does not lose it
  useEffect(() => {
    try { tab.set(draftKey, JSON.stringify({ f, type, pay, zone, applied, open: true })); } catch {}
  }, [f, type, pay, zone, applied, draftKey]);


  const z = zones.find((x) => x.id === zone);
  const delivery = type === "delivery" && z ? Number(z.delivery_fee) : 0;
  const fee = SERVICE(subtotal);
  const localTotal = Math.round((subtotal + fee + delivery) * 100) / 100;
  // the restaurant's minimum order comes back with the server quote, so the button waits until it is met
  const minNeed = q && Number(q.min_order) > 0 && q.min_order_met === false ? Number(q.min_order) - Number(q.subtotal) : 0;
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
      const orderPath = "/order?id=" + o.id + "&token=" + encodeURIComponent(o.public_token);
      store.set("menue:last", JSON.stringify({ id: o.id, token: o.public_token, slug }));
      addActiveOrder({ id: o.id, token: o.public_token, slug, name: menu.restaurant && menu.restaurant.name, n: o.order_number, total: o.total, type: o.order_type, st: o.status });
      // the next checkout on this device starts from these details (all editable there)
      saveProfile({
        type, pay,
        customer_name: f.customer_name.trim(), customer_phone: f.customer_phone,
        delivery_address: f.delivery_address, address_landmark: f.address_landmark,
        building_number: f.building_number, floor_number: f.floor_number, apartment_number: f.apartment_number,
        zone_id: zone || "", area_name: (z && z.area_name) || "", zone_name: (z && z.zone_name) || "",
      });
      store.del("menue:cart:" + slug);
      tab.del(draftKey);
      const url = res.payment && res.payment.checkout_url;
      if (url) {
        setGo(true);
        // The order page takes the place of the checkout in the browser's history, so a back from
        // the payment page lands on the order (with its pay button), never on an empty checkout.
        try { history.replaceState(null, "", orderPath); } catch {}
        location.href = url;
      } else {
        // wallet and cash stay on our own pages: the order page opens and starts the payment itself
        location.replace(orderPath + (pay === "cash" ? "" : "&pay=1"));
      }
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

  if (go) return <PayScreen title={t("pay_go_t")} sub={t("pay_go_s")} secure={t("pay_secure")} brand={t("brand")} />;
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
                  {zoneList.map((x) => <option key={x.id} value={x.id}>{[x.area_name, x.zone_name].filter(Boolean).join(" · ")} · {money(x.delivery_fee, t)}</option>)}
                </select>
                {!zone && <div className="mute" style={{ fontSize: "var(--fs-xs)", marginTop: "var(--sp-2)" }}>{t("fee_note")}</div>}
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
            {minNeed > 0 && <div className="err" style={{ marginTop: "var(--sp-2)" }}>⚠️ {t("min_order")} {money(q.min_order, t)} — {t("min_order_short")} {money(minNeed, t)}</div>}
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
          <button className="btn" style={{ marginTop: "var(--sp-3)" }} disabled={busy || minNeed > 0} onClick={submit}>
            {busy ? t("working") : pay === "cash" ? t("place") + " · " + money(total, t) : t("place_pay") + " · " + money(total, t)}
          </button>
          {SITE_KEY ? <p className="mute center" style={{ marginTop: "var(--sp-2)", fontSize: "var(--fs-xs)" }}>🔒 {t("secure")}</p> : null}
        </div>
      </div>
    </Scrim>
  );
}
