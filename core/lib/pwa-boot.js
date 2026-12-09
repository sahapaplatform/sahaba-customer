// سكربت صغير بيتحط في <head> قبل أي React (شوف app/layout.jsx).
// المتصفح بيبعت beforeinstallprompt مرة واحدة بس في تحميل الصفحة، ولو الليستنر لسه
// ما اتصلش (React لسه ما اشتغلش) الدعوة بتضيع للأبد — والزرار بيقع على "الخطوات اليدوية"
// بدل التثبيت بضغطة واحدة. السكربت ده بيمسكها من أول لحظة ويحفظها على window.__pwa،
// وكمان بيسجّل عامل الخدمة بدري عشان شرط التثبيت في كروم يتحقق في أول تحميل.
export const PWA_BOOT = `(function(){
  try{
    var w = window;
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
    // مساحة التخزين المحلية اتسمّت من الاسم القديم (menue) لـsahaba.
    // النقل بيحصل مرة واحدة هنا قبل أي قراءة من React، فسلة أو طلب محفوظ على جهاز
    // العميل من النسخة القديمة بيفضل مكانه بدل ما يضيع.
    try{
      [w.localStorage, w.sessionStorage].forEach(function(s){
        if (!s) return;
        var ks = [], i, k, v;
        for (i = 0; i < s.length; i++) { k = s.key(i); if (k && k.indexOf('menue:') === 0) ks.push(k); }
        for (i = 0; i < ks.length; i++) {
          v = s.getItem(ks[i]);
          k = 'sahaba:' + ks[i].slice(6);
          // مبنكتبش فوق قيمة موجودة في المساحة الجديدة: العميل ممكن يكون استخدم
          // النسخة الجديدة بعد النقل، وسلة/طلب أحدث في sahaba مايتغطّاش بقيمة menue قديمة.
          if (v !== null && s.getItem(k) === null) s.setItem(k, v);
          s.removeItem(ks[i]);
        }
      });
    } catch (_) {}
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/^(localhost|127\\.)/.test(location.hostname)) {
      try { navigator.serviceWorker.register('/sw.js').catch(function(){}); } catch (_) {}
    }
  } catch (_) {}
})();`;
