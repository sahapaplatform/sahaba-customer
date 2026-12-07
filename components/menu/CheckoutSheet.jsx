"use client";
import { useEffect, useRef, useState } from "react";
import { createOrder, quote, uuid, store, tab, addActiveOrder, getProfile, saveProfile, getQueued } from "../../lib/api";
import { money } from "../../lib/i18n";
import { deliverySettings, minOrderGap } from "../../lib/card";
import Scrim from "./Scrim";
import PayScreen from "../PayScreen";
import PointSheet from "../home/PointSheet";

const SERVICE = (s) => Math.round((s * 0.02 + 3) * 100) / 100;

// Checkout sheet: order type, customer details, address, payment, coupon and totals.
// Totals always come from the server quote, so they match what the order will use.
export default function CheckoutSheet({ slug, menu, cart, subtotal, point, onPoint, onClose, t }) {
  // التوصيل بيتعرض بس لو المتجر بيوصّل (accepts_delivery) وبيقدر يوصل لنقطة العميل.
  // لو المتجر مش بيوصّل خالص، أو النقطة بره نطاقه، بنقول للعميل السبب بدل ما نخبّي التوصيل في صمت.
  const ds = deliverySettings(menu.restaurant);
  const outOfRange = !!(menu.delivery && menu.delivery.fee == null);
  const canDeliver = ds.enabled && !outOfRange;
  // أقل طلب جاي مع منيو المتجر نفسه، فالعميل يعرف الناقص قبل ما عرض السعر يرجع
  const minGap = minOrderGap(menu.restaurant, subtotal);
  const methods = (menu.payment_methods && menu.payment_methods.length ? menu.payment_methods : ["cash", "card", "wallet"]);
  // The store can close while the checkout is open: the live menu refresh flips this, the banner shows and
  // the order button is blocked here, the same way the server quote and the order answer RESTAURANT_CLOSED.
  const closed = !!(menu.restaurant && menu.restaurant.is_open_for_orders === false);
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
  // A store that does not reach the customer can only be picked up: never open the sheet on a mode that cannot work.
  const [type, setType] = useState(() => {
    if (draft.type === "pickup" || draft.type === "delivery") return draft.type === "delivery" && !canDeliver ? "pickup" : draft.type;
    if (!canDeliver) return "pickup";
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
  const [mapOpen, setMapOpen] = useState(false); // the customer fixes his pin on the map
  const [busy, setBusy] = useState(false);
  const [go, setGo] = useState(false);
  const [queued, setQueued] = useState(false);              // handing the customer over to the payment page
  useEffect(() => { const back = (e) => { if (e.persisted) { setGo(false); setBusy(false); submitting.current = false; } }; window.addEventListener("pageshow", back); return () => window.removeEventListener("pageshow", back); }, []);
  const [err, setErr] = useState("");
  const [applied, setApplied] = useState(typeof draft.applied === "string" ? draft.applied : ""); // coupon code that the server accepted
  const [couponBusy, setCouponBusy] = useState(false);
  const [q, setQ] = useState(null);                // server quote (totals + coupon verdict)
  const [qErr, setQErr] = useState("");
  // The idempotency key lives with the draft in this tab's sessionStorage. If the network drops after the order
  // reached the server and the customer reloads, the same draft sends the same key, so the server returns the
  // order it already made instead of creating a second one. A new key is made only after an answer that says
  // the order was not created, and the key is deleted together with the draft once the order exists.
  const keyKey = draftKey + ":key";
  const key = useRef(null);
  if (key.current === null) { key.current = tab.get(keyKey) || uuid(); tab.set(keyKey, key.current); }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  // keep the draft for this tab: a refresh, or a back from the payment page, does not lose it
  useEffect(() => {
    try { tab.set(draftKey, JSON.stringify({ f, type, pay, applied, open: "checkout" })); } catch {}
  }, [f, type, pay, applied, draftKey]);


  const fee = SERVICE(subtotal);
  const localTotal = Math.round((subtotal + fee) * 100) / 100;
  // the restaurant's minimum order comes back with the server quote, so the button waits until it is met
  const minNeed = q && Number(q.min_order) > 0 && q.min_order_met === false ? Number(q.min_order) - Number(q.subtotal) : 0;
  const cashLabel = type === "delivery" ? t("cash_delivery") : t("cash_pickup");
  const cashDesc = type === "delivery" ? t("cash_desc") : t("cash_desc_pickup");

  const items = () => cart.map((l) => ({ menu_item_id: l.item_id, variant_id: l.variant_id || undefined, quantity: l.qty, modifier_option_ids: l.mods, item_notes: l.notes || undefined }));
  const quoteBody = (code) => {
    const b = { slug, order_type: type, items: items() };
    if (type === "delivery" && point) { b.delivery_lat = point.lat; b.delivery_lng = point.lng; }
    if (code) b.coupon_code = code;
    return b;
  };

  // Totals always come from the server, so the coupon and the fees are the same numbers the order will use.
  useEffect(() => {
    if (type === "delivery" && !point) { setQ(null); setQErr(""); return; }
    let live = true;
    const id = setTimeout(() => {
      quote(quoteBody(applied))
        .then((r) => { if (live) { setQ(r); setQErr(""); } })
        .catch((e) => { if (live) { setQ(null); setQErr(t(e.code) !== e.code ? t(e.code) : t("quote_failed")); } });
    }, 150);
    return () => { live = false; clearTimeout(id); };
  }, [type, point && point.lat, point && point.lng, applied]);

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

  const serverTotal = q ? Number(q.total) : null;
  const total = serverTotal != null ? serverTotal : localTotal;
  const coupon = q && q.coupon;
  const couponChecked = f.coupon_code.trim() && !couponBusy && q && (q.coupon ? true : applied === "");

  const submitting = useRef(false);
  const submit = async () => {
    if (submitting.current) return; // double tap: only the first tap goes through
    setErr("");
    if (closed) return setErr(t("closed"));
    if (!f.customer_name.trim()) return setErr(t("need_name"));
    if (!/^01\d{9}$/.test(f.customer_phone)) return setErr(t("bad_phone"));
    if (type === "delivery") { if (!point) { setMapOpen(true); return setErr(t("need_pin")); } if (!f.delivery_address.trim()) return setErr(t("need_addr")); }
    submitting.current = true;
    setBusy(true);
    // إجمالي اللحظة: بنجيب اقتباس جديد قبل إنشاء الطلب، والتوكن الموقّع بتاعه هو اللي بيتبعت.
    // لو الإجمالي اتغير عن اللي العميل شايفه، مفيش طلب بيتعمل: بنعرض السعر الجديد وهو بيأكد تاني.
    let fresh;
    try {
      fresh = await quote(quoteBody(applied));
    } catch (e) {
      setErr(t(e.code) !== e.code ? t(e.code) : t("quote_failed"));
      submitting.current = false;
      setBusy(false);
      return;
    }
    setQ(fresh);
    setQErr("");
    if (serverTotal != null && Math.abs(Number(fresh.total) - serverTotal) > 0.004) {
      setErr(t("price_changed"));
      submitting.current = false;
      setBusy(false);
      return;
    }
    const body = {
      slug, order_type: type, payment_method: pay, customer_name: f.customer_name.trim(), customer_phone: f.customer_phone,
      customer_notes: f.customer_notes || undefined, coupon_code: applied || undefined,
      items: items(), quote_token: fresh.quote_token,
      return_url: location.origin + "/return",
    };
    if (type === "delivery") Object.assign(body, { delivery_lat: point.lat, delivery_lng: point.lng, delivery_address: f.delivery_address, address_landmark: f.address_landmark || undefined, building_number: f.building_number || undefined, floor_number: f.floor_number || undefined, apartment_number: f.apartment_number || undefined });
    try {
      let res = await createOrder(body, key.current);
      // The API accepts instantly and hands back the order number; the order itself is created a
      // moment later by the queue worker, so the checkout waits on the queue row and shows قيد التجهيز.
      if (res.queue_id && !res.order) {
        setQueued(true);
        const t0 = Date.now();
        let q = null;
        while (Date.now() - t0 < 30000) {
          try { q = await getQueued(res.queue_id); } catch { q = null; }
          if (q && (q.status === "done" || q.status === "failed")) break;
          await new Promise((r) => setTimeout(r, 800));
        }
        setQueued(false);
        if (!q || q.status === "failed" || q.status === "timeout" || !q.order) {
          throw Object.assign(new Error((q && q.error_code) || "QUEUE_TIMEOUT"), { code: (q && q.error_code) || "QUEUE_TIMEOUT" });
        }
        res = { order: q.order, payment: (q.result && q.result.payment) || null };
      }
      const o = res.order;
      // no token in the URL: the order page reads it from this device's order record
      const orderPath = "/order?id=" + o.id;
      store.set("menue:last", JSON.stringify({ id: o.id, token: o.public_token, slug }));
      addActiveOrder({ id: o.id, token: o.public_token, slug, name: menu.restaurant && menu.restaurant.name, n: o.order_number, total: o.total, type: o.order_type, st: o.status, pay: o.payment_status, pm: o.payment_method });
      // the next checkout on this device starts from these details (all editable there)
      saveProfile({
        type, pay,
        customer_name: f.customer_name.trim(), customer_phone: f.customer_phone,
        delivery_address: f.delivery_address, address_landmark: f.address_landmark,
        building_number: f.building_number, floor_number: f.floor_number, apartment_number: f.apartment_number,
      });
      store.del("menue:cart:" + slug);
      tab.del(draftKey);
      tab.del(keyKey);
      const url = res.payment && res.payment.checkout_url;
      if (url) {
        setGo(true);
        // The payment page takes the place of the checkout in the browser's history (location.replace),
        // so a back from the payment page lands on the restaurant menu - never on an empty checkout or
        // on a half-filled form. The return_url brings the customer to the order page afterwards.
        location.replace(url);
      } else {
        // wallet and cash stay on our own pages: the order page opens and starts the payment itself
        location.replace(orderPath + (pay === "cash" ? "" : "&pay=1"));
      }
    } catch (e) {
      if (e.code === "PRICE_CHANGED" || e.code === "QUOTE_REQUIRED") {
        // السعر اتغير بين الاقتباس والطلب: بنجيب الاقتباس الجديد ونعرضه، والعميل بيأكد على السعر الجديد
        try { setQ(await quote(quoteBody(applied))); } catch {}
        setQErr("");
        setErr(t("price_changed"));
      } else {
        setErr(t(e.code) !== e.code ? t(e.code) : t("err"));
      }
      submitting.current = false;
      setBusy(false);
      // Keep the same idempotency key when the answer never came back (network, timeout, server error):
      // the order may have been created, and retrying with the same key can never create a second one.
      // QUEUE_TIMEOUT is the same case: the queue row is still there and the worker can create the order
      // a moment after the checkout gave up waiting, so a fresh key here would allow a second order.
      const unanswered = e.network || (e.status && e.status >= 500) || e.code === "QUEUE_TIMEOUT";
      if (!unanswered) { key.current = uuid(); tab.set(keyKey, key.current); }
    }
  };

  if (go) return <PayScreen title={t(queued ? "queued_t" : "pay_go_t")} sub={t(queued ? "queued_s" : "pay_go_s")} secure={t("pay_secure")} brand={t("brand")} />;
  return (
    <Scrim onClose={busy ? () => {} : onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className="head"><div><h2>{t("checkout")}</h2><div className="mute">{cart.reduce((s, l) => s + l.qty, 0)} {t("items")} · {money(total, t)}</div></div><button className="close" onClick={onClose} disabled={busy}>✕</button></div>
        <div className="body">
          {closed && <div className="note" role="status" style={{ marginBottom: "var(--sp-3)" }}>⚠️ {t("closed")}</div>}
          {ds.enabled && outOfRange && (
            <div className="note" role="status" style={{ marginBottom: "var(--sp-3)" }}>🛵 {t("out_of_range_short")} — {t("pickup_only")}</div>
          )}
          <div className="block" style={{ marginTop: "var(--sp-1)" }}>
            <div className="lbl">{t("order_type")}</div>
            <div className="grid2">
              {canDeliver && (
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
                <label>{t("your_location")}</label>
                <button type="button" className="placebar" style={{ marginTop: 0 }} onClick={() => setMapOpen(true)}>
                  <svg className="pin" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z" /><circle cx="12" cy="10" r="2.6" /></svg>
                  <span className={"txt" + (point ? "" : " dim")}>{point ? t("delivery_to_pin") : t("set_location")}</span>
                  <span className="chg">{point ? t("change") : t("set_short")}</span>
                </button>
              </div>
              <div className="field"><label>{t("address")}</label><input className="input" value={f.delivery_address} onChange={set("delivery_address")} placeholder={t("address_ph")} /></div>
              <div className="field"><label>{t("landmark")}</label><input className="input" value={f.address_landmark} onChange={set("address_landmark")} /></div>
              <div className="grid3" style={{ marginTop: "var(--sp-3)" }}>
                <div><label style={{ fontSize: "var(--fs-sm)", fontWeight: 800, color: "var(--ink-2)" }}>{t("building")}</label><input className="input" value={f.building_number} onChange={set("building_number")} /></div>
                <div><label style={{ fontSize: "var(--fs-sm)", fontWeight: 800, color: "var(--ink-2)" }}>{t("floor")}</label><input className="input" value={f.floor_number} onChange={set("floor_number")} /></div>
                <div><label style={{ fontSize: "var(--fs-sm)", fontWeight: 800, color: "var(--ink-2)" }}>{t("apt")}</label><input className="input" value={f.apartment_number} onChange={set("apartment_number")} /></div>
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
            {pay !== "cash" && <div className="note" style={{ marginTop: "var(--sp-2)" }}>🤍 {t("refund_note")}</div>}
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
              <div style={{ marginTop: "var(--sp-2)", color: "var(--ok-strong)", fontWeight: 700 }}>✅ {t("coupon_ok")} {money(coupon.discount, t)}</div>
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
            {q && Number(q.tax) > 0 && <div className="r"><span>{t("tax")}</span><span>{money(q.tax, t)}</span></div>}
            {type === "delivery" && <div className="r"><span>{t("delivery")}</span><span>{q ? money(q.delivery_fee, t) : "—"}</span></div>}
            {q && Number(q.discount) > 0 && <div className="r" style={{ color: "var(--ok-strong)", fontWeight: 800 }}><span>{t("discount")}</span><span>− {money(q.discount, t)}</span></div>}
            <div className="r total"><span>{t("total")}</span><span>{money(total, t)}</span></div>
            {pay === "cash" && <div className="note" style={{ marginTop: "var(--sp-2)" }}>💵 {cashLabel} — {cashDesc}</div>}
            {q && Array.isArray(q.discount_notes) && q.discount_notes.map((n, i) => <div key={i} className="note" style={{ marginTop: "var(--sp-2)" }}>🏷️ {t("disc_needs_min")} {n.text_ar} {t("disc_needs_min2")} {money(n.min_order_amount, t)}</div>)}
            {(minGap || minNeed > 0) && (
              <div className="err" style={{ marginTop: "var(--sp-2)" }}>
                ⚠️ {t("min_order")} {money(minGap ? minGap.min : q.min_order, t)} — {t("min_order_short")} {money(minGap ? minGap.missing : minNeed, t)}
              </div>
            )}
          </div>

          {err && <div className="err">{err}</div>}
          <button className="btn" style={{ marginTop: "var(--sp-3)" }} disabled={busy || minNeed > 0 || !!minGap || closed} onClick={submit}>
            {busy ? t("working") : pay === "cash" ? t("place") + " · " + money(total, t) : t("place_pay") + " · " + money(total, t)}
          </button>
        </div>
      </div>
      <PointSheet open={mapOpen} point={point} t={t}
        onApply={(p) => { onPoint(p); setMapOpen(false); setErr(""); }} onClose={() => setMapOpen(false)} />
    </Scrim>
  );
}
