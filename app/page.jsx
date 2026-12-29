"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { useLang } from "../core/lib/i18n";
import { adClick } from "../core/lib/api";
import RestaurantCard from "../features/home/RestaurantCard";
import AdsRow from "../features/home/AdsRow";
import { dragScroll } from "../core/lib/dragscroll";
import { AllFace, CatItem, catName } from "../features/home/FoodCats";
import FoodCatsSheet from "../features/home/FoodCatsSheet";
import StoreTypes from "../features/home/StoreTypes";
import PlaceLine from "../features/home/PlaceLine";
import PointSheet from "../components/PointSheet";
import MyOrdersButton from "../features/orders/MyOrdersButton";
import InstallButton from "../features/pwa/InstallButton";
import { resumePath } from "../core/lib/nav";
import useRestaurants, { AD_AT, AD_BLOCK, AD_MAX_BLOCKS } from "../features/home/useRestaurants";


export default function Home() {
  const { t, lang, toggle } = useLang();
  // التطبيق المثبت بيتفتح على "/" كل مرة، فالعميل بيتحدف للرئيسية وهو في نص الطلب.
  // لو دي فتحة جديدة للتطبيق المثبت وفيه صفحة كان فيها، نرجّعه عليها على طول (قبل أي طلب موقع).
  useEffect(() => {
    const back = resumePath();
    if (back) { try { location.replace(back); } catch {} }
  }, []);
  // remember the scroll position of the list so coming back lands exactly where the customer left
  useEffect(() => {
    let tm = 0, last = -1;
    const save = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        const y = window.scrollY;
        if (y === last) return;
        last = y;
        try { sessionStorage.setItem("sahaba:homeY", String(y)); } catch {}
      }, 120);
    };
    window.addEventListener("scroll", save, { passive: true });
    return () => { window.removeEventListener("scroll", save); clearTimeout(tm); };
  }, []);
  // كل بيانات الصفحة (الموقع، المتاجر، التصنيفات، الأنواع، بلوك المميزين) من hook لوحده
  const [err] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetCats, setSheetCats] = useState(false);
  const [cat, setCat] = useState("");
  const [stype, setStype] = useState("");     // التصنيف الرئيسي المختار
  const {
    point, busy, locMsg, setLocMsg, applyPoint,
    list, listErr, zoneOk,
    types, typeId, typeBar, serverCats, visibleCats, activeCat, shown,
    adItems, adTitle, plain,
  } = useRestaurants({ t, cat, stype, onNeedPoint: () => setSheetOpen(true) });

  const restored = useRef(false);
  useEffect(() => {
    if (!list || restored.current) return;
    restored.current = true;
    try {
      const y = Number(sessionStorage.getItem("sahaba:homeY") || 0);
      if (y > 0) requestAnimationFrame(() => window.scrollTo(0, y));
    } catch {}
  }, [list]);

  // المسافة تحت آخر كارت: بتتحسب من الشريط العائم نفسه مش رقم ثابت. لو الشريط فاضي
  // (مفيش طلبات والتطبيق متثبت) يسيب 10px بس؛ لو فيه أزرار يسيب ارتفاعها + مكانها + 10px.
  useEffect(() => {
    const body = document.querySelector(".home-body");
    const fab = document.querySelector(".fab");
    if (!body || !fab) return;
    const apply = () => {
      const h = fab.getBoundingClientRect().height;
      body.style.paddingBottom = (h > 0 ? h + 16 + 10 : 10) + "px";
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(fab);
    const mo = new MutationObserver(apply);
    mo.observe(fab, { childList: true, subtree: true });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, []);

  return (
    <main className="app home">
      <div className="topbar"><div className="in">
        <div className="brand">
          <span className="logo-tile"><img src="/logo-tile.png" alt={t("brand")} width="46" height="46" /></span>
          <span className="brand-ttl">{t("home_short")}</span>
        </div>
        <div style={{ flex: 1 }} />
        <button className="iconbtn" onClick={toggle} aria-label={t("lang")}>{t("lang")}</button>
      </div></div>

      <div className="pad home-body">
        <PlaceLine has={!!point} busy={busy} onOpen={() => { setLocMsg(null); setSheetOpen(true); }} t={t} />

        {err && <div className="err">{err}</div>}

        {point && (
          <>
            {typeBar && (
              <StoreTypes
                types={types}
                active={typeId}
                lang={lang}
                t={t}
                onPick={(id) => { setStype(id); setCat(""); }}
              />
            )}
            {/* أول بلوك مميز فوق التصنيفات (طلب أحمد) — البلوكات التانية بتفضل بعد ٦-٧ متاجر */}
            {adItems.length >= 1 && <AdsRow items={adItems.slice(0, AD_BLOCK)} t={t} lang={lang} onPick={adClick} title={adTitle} />}
            {serverCats && visibleCats.length > 0 && (
              <div className="fcats" ref={dragScroll}>
                {visibleCats.map((c) => (
                  <CatItem key={c.id} c={c} name={catName(c, lang)} on={activeCat === c.id} onPress={() => setCat(activeCat === c.id ? "" : c.id)} />
                ))}
                <button type="button" className="fcat" onClick={() => setSheetCats(true)}>
                  <AllFace />
                  <span className="fc-name">{t("view_all")}</span>
                </button>
              </div>
            )}
            {listErr && <div className="err">{listErr}</div>}
            {!list && !listErr && <div className="rc-skel" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="skel rc-skel-row" />)}</div>}
            {/* «مش بنوصّل منطقتك» بتظهر بس لما مفيش ولا متجر بيوصّل للنقطة دى (السطر اللى تحت).
                متجر بيوصّل بمندوبه هو مش محتاج منطقة المنصة، فلو مداه واصل العميل يشوف المتجر
                من غير ما نقوله إننا مش بنوصّل منطقته. */}
            {/* رسالة المنطقة بتفضل على القايمة الكاملة (مفيش ولا متجر بيوصّل للنقطة دى).
                لو القايمة فيها متاجر بس النوع/التصنيف المختار مفلتر على الفاضي، بنقول للعميل
                إن مفيش متاجر من النوع ده — بدل مساحة بيضا (عيب ٢٩ ديسمبر ٢٠٢٦). */}
            {list && list.length === 0 && !listErr && <div className="note">{zoneOk === false ? t("out_of_zone") : t("no_restaurants")}</div>}
            {list && list.length > 0 && shown.length === 0 && !listErr && (
              <div className="note" data-testid="empty-filter">{activeCat ? t("no_stores_cat") : t("no_stores_type")}</div>
            )}
            <div className="rc-list anim" key={activeCat}>
              {plain.map((r, i) => (
                <Fragment key={r.id}>
                  <RestaurantCard r={r} t={t} lang={lang} />
                  {adItems.length >= 1 && AD_AT.indexOf(i + 1) >= 0 && AD_AT.indexOf(i + 1) <= AD_MAX_BLOCKS - 2 && i + 1 < plain.length && (
                    <AdsRow
                      items={adItems.slice((AD_AT.indexOf(i + 1) + 1) * AD_BLOCK, (AD_AT.indexOf(i + 1) + 2) * AD_BLOCK)}
                      t={t}
                      lang={lang}
                      onPick={adClick}
                      title={adTitle}
                      repeat
                    />
                  )}
                </Fragment>
              ))}
            </div>
          </>
        )}

        {!point && !busy && !err && <div className="note need-place">{t("need_place")}</div>}
      </div>

      <PointSheet
        open={sheetOpen} point={point} msg={locMsg} t={t}
        onApply={(p) => { applyPoint(p); setSheetOpen(false); setLocMsg(null); }}
        onClose={() => setSheetOpen(false)}
      />
      <FoodCatsSheet
        open={sheetCats} cats={visibleCats} lang={lang} t={t} picked={activeCat}
        onApply={(id) => { setCat(id || ""); setSheetCats(false); }}
        onClose={() => setSheetCats(false)}
      />

      {/* السلة بتاعت العميل: طلباته من أي مطعم، عائمة على الشاشة */}
      <div className="fab"><MyOrdersButton /><InstallButton /></div>
    </main>
  );
}
