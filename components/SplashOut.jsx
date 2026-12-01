"use client";
import { useEffect } from "react";

// شاشة الافتتاح: بتتعرض من الـ HTML نفسه قبل أي JS، ودي بس اللي بتطفيها:
// أول ما الصفحة تجهز (load) وبعد 850ms على الأقل عشان ما ترمش، وبحد أقصى 2.6s لو الشبكة بطيأت.
export default function SplashOut() {
  useEffect(() => {
    const el = document.getElementById("splash");
    if (!el) return;
    const start = Date.now();
    const MIN = 850, MAX = 2600;
    let done = false;
    const out = () => {
      if (done) return;
      done = true;
      el.classList.add("out");
      setTimeout(() => el.remove(), 600);
    };
    const ready = () => setTimeout(out, Math.max(0, MIN - (Date.now() - start)));
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready, { once: true });
    const fail = setTimeout(out, MAX);
    return () => { window.removeEventListener("load", ready); clearTimeout(fail); };
  }, []);
  return null;
}
