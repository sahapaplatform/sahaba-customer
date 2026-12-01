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
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/^(localhost|127\\.)/.test(location.hostname)) {
      try { navigator.serviceWorker.register('/sw.js').catch(function(){}); } catch (_) {}
    }
  } catch (_) {}
})();`;
