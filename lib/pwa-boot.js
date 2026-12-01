// سكربت صغير بيتحط في <head> قبل أي React (شوف app/layout.jsx). بيعمل حاجتين:
//
// ١) المتصفح بيبعت beforeinstallprompt مرة واحدة بس في تحميل الصفحة، ولو الليستنر لسه
// ما اتصلش (React لسه ما اشتغلش) الدعوة بتضيع للأبد — والزرار بيقع على "الخطوات اليدوية"
// بدل التثبيت بضغطة واحدة. السكربت ده بيمسكها من أول لحظة ويحفظها على window.__pwa،
// وكمان بيسجّل عامل الخدمة بدري عشان شرط التثبيت في كروم يتحقق في أول تحميل.
//
// ٢) ذاكرة التنقل: التطبيق المثبت بيفتح على "/" كل مرة، حتى بعد ما يتقفل خالص ويتشال من
// قايمة التطبيقات الأخيرة — فالعميل بيتحدف للرئيسية وهو في نص الطلب. هنا بنقرا آخر صفحة
// ونرجّعه عليها قبل ما الصفحة ترسم أصلاً (مفيش رمشة للرئيسية)، وكمان بنسجّل آخر صفحة
// وقت ما التطبيق يروح للخلفية أو يتقفل.
// المفاتيح والقواعد نفس اللي في lib/nav.js — أي تغيير هناك لازم يتغير هنا كمان.
export const PWA_BOOT = `(function(){
  var w = window;
  var KEY = 'menue:lastPath', MAX = 2 * 60 * 60 * 1000;
  var ls = null;
  try { ls = w.localStorage; } catch (_) {}
  function curPath(){ try { return String(location.pathname || '/') + String(location.search || ''); } catch (_) { return ''; } }
  function rootOf(p){ var q = p.indexOf('?'); return q < 0 ? p : p.slice(0, q); }
  function readLast(){
    if (!ls) return null;
    try {
      var v = JSON.parse(ls.getItem(KEY) || 'null');
      if (!v || typeof v.p !== 'string' || v.p.charAt(0) !== '/') return null;
      return v;
    } catch (_) { return null; }
  }
  function writeLast(p){
    if (!ls) return;
    if (!p || p.charAt(0) !== '/' || p.indexOf('/return') === 0) return;
    try { ls.setItem(KEY, JSON.stringify({ p: p, t: Date.now() })); } catch (_) {}
  }
  function isStandalone(){
    try { return !!(w.matchMedia('(display-mode: standalone)').matches || w.navigator.standalone === true); } catch (_) { return false; }
  }
  function resumeTarget(){
    var cur = curPath();
    if (!isStandalone() || rootOf(cur) !== '/') return '';
    var v = readLast();
    if (!v || typeof v.t !== 'number') return '';
    var age = Date.now() - v.t;
    if (!(age >= 0 && age < MAX)) return '';
    if (v.p === cur || rootOf(v.p) === '/' || v.p.indexOf('/return') === 0) return '';
    return v.p;
  }
  try {
    w.__pwa = { bip: null, installed: false };
    w.addEventListener('beforeinstallprompt', function(e){
      e.preventDefault();
      w.__pwa.bip = e;
      try { w.dispatchEvent(new Event('pwa:bip')); } catch (_) {}
    });
    w.addEventListener('appinstalled', function(){
      w.__pwa.installed = true;
      w.__pwa.bip = null;
      try { w.dispatchEvent(new Event('pwa:installed')); } catch (_) {}
    });
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/^(localhost|127\\.)/.test(location.hostname)) {
      try { navigator.serviceWorker.register('/sw.js').catch(function(){}); } catch (_) {}
    }
    // آخر صفحة بتتسجل مع كل تنقّل (NavMemory) وكمان لما التطبيق يروح للخلفية أو يتقفل،
    // لأن في ستاندالون pagehide هو آخر حدث بيوصل قبل ما الأندرويد يقتل التطبيق.
    var save = function(){ try { writeLast(curPath()); } catch (_) {} };
    w.addEventListener('pagehide', save);
    w.addEventListener('beforeunload', save);
    try { document.addEventListener('visibilitychange', function(){ if (document.hidden) save(); }); } catch (_) {}
  } catch (_) {}
  // الرجوع لآخر صفحة: قبل أي React، وقبل ما الرئيسية ترسم.
  try {
    var back = resumeTarget();
    if (back) location.replace(back);
    else if (isStandalone()) writeLast(curPath());
  } catch (_) {}
})();`;
