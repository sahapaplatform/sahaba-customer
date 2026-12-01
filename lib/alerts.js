"use client";
// تنبيه صوتي جوه الموقع لما حالة الطلب تتغير.
// إشعار الويب بيعرض إشعار بصوت النظام، ومش مضمون إنه مسموع (الموبايل على سايلنت،
// قناة إشعارات مكتومة، أو المتصفح مخفي). الصوت ده بيشتغل طول ما الموقع مفتوح، ومحتاج
// لمسة واحدة من العميل الأول لأن المتصفحات ما بتسمحش بالصوت قبل تفاعل.

const TONES = [
  { f: 880, at: 0, dur: 0.18 },
  { f: 1175, at: 0.22, dur: 0.18 },
  { f: 1568, at: 0.44, dur: 0.34 },
];
const VIBRATE = [280, 120, 280, 120, 520];

let ctx = null;
let unlocked = false;

// الحالة اتغيرت فعلاً؟ (أول قراءة للطلب مش تغيير، عشان ما نزعجش العميل بزفة عند الفتح)
export function statusChanged(prev, next) {
  if (!prev || !next) return false;
  return String(prev) !== String(next);
}

// للاختبارات: نفس النغمة اللي بتتسمع
export function alertPattern() { return TONES.map((t) => ({ ...t })); }
export function vibratePattern() { return VIBRATE.slice(); }

function audio() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) { try { ctx = new AC(); } catch { return null; } }
  return ctx;
}

// فتح الصوت بأول لمسة (نغمة صامتة، مش مسموعة)
export function unlockAlerts() {
  if (unlocked) return;
  const c = audio();
  if (!c) return;
  const go = () => {
    try {
      const g = c.createGain(); g.gain.value = 0.0001;
      const o = c.createOscillator(); o.frequency.value = 440;
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + 0.02);
      unlocked = true;
    } catch { /* مش مشكلة */ }
  };
  if (c.state === "suspended") c.resume().then(go).catch(() => {});
  else go();
}

// نغمة تنبيه عالية + رجّة
export function playAlert() {
  const c = audio();
  if (c && c.state === "suspended") c.resume().catch(() => {});
  if (c) {
    const t0 = c.currentTime + 0.02;
    for (const { f, at, dur } of TONES) {
      try {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "sine";
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + at);
        g.gain.exponentialRampToValueAtTime(0.85, t0 + at + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t0 + at); o.stop(t0 + at + dur + 0.02);
      } catch { /* مش مشكلة */ }
    }
  }
  try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(VIBRATE); } catch { /* مش مشكلة */ }
}
