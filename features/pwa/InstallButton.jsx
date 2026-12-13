"use client";
import { useState } from "react";
import { usePwa } from "./PwaProvider";
import { useSheetLock } from "../../core/lib/sheet-lock";
import { useLang } from "../../core/lib/i18n";
import CloseIcon from "../../components/ui/CloseIcon";

// زرار "ثبت التطبيق" العائم. بيظهر لما المتصفح يسمح بالتثبيت (beforeinstallprompt)،
// ولو المتصفح مش بيدّي الدعوة (آيفون مثلًا) بيفتح خطوات التثبيت اليدوية.
export default function InstallButton() {
  const { installable, installed, hint, promptInstall } = usePwa();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  useSheetLock(open); // ورقة الخطوات مفتوحة = اقفل السحب للتحديث
  if (installed) return null;

  const click = async () => {
    if (installable) {
      const r = await promptInstall();
      if (r !== "hint") return;
    }
    setOpen(true);
  };

  return (
    <>
      <button className="mobtn pwa-inst" onClick={click} data-testid="pwa-install">
        <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3.5v10.5" />
          <path d="M7.5 10.5 12 15l4.5-4.5" />
          <path d="M4.5 16.5v2A2 2 0 0 0 6.5 20.5h11a2 2 0 0 0 2-2v-2" />
        </svg>
        <span>{t("pwa_install")}</span>
      </button>
      {open && (
        <div className="scrim" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="grab" />
            <div className="head"><div><h2>{t("pwa_install_t")}</h2><div className="mute">{t("pwa_install_s")}</div></div><button className="close" onClick={() => setOpen(false)} aria-label={t("close")}><CloseIcon /></button></div>
            <div className="body">
              <div className="pwa-steps">
                {hint === "ios"
                  ? <p>{t("pwa_ios_hint")}</p>
                  : <><p>{t("pwa_other_hint")}</p><p className="mute" style={{ marginTop: "var(--sp-2)" }}>{t("pwa_other_installed")}</p></>}
              </div>
              <button className="btn" onClick={() => setOpen(false)}>{t("done")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
