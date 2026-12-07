"use client";

// سطر "موقعك": سطر واحد رفيع بيفتح شيت الخريطة. مفيش اسم مكان، بس موقع العميل.
export default function PlaceLine({ has, busy, onOpen, t }) {
  const text = busy ? t("locating") : has ? t("your_location") : t("set_location");
  return (
    <button type="button" className="placebar" onClick={onOpen} aria-label={t("place_title")}>
      <svg className="pin" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z" /><circle cx="12" cy="10" r="2.6" /></svg>
      <span className={"txt" + (busy || !has ? " dim" : "")}>{text}</span>
      <span className="chg">{t("change")}</span>
    </button>
  );
}
