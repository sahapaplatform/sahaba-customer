"use client";
import { useState } from "react";
import { usePwa } from "./PwaProvider";
import { useLang } from "../../lib/i18n";

// زرار "ثبت التطبيق" العائم. بيظهر لما المتصفح يسمح بالتثبيت (beforeinstallprompt)،
// ولو المتصفح مش بيدّي الدعوة (آيفون مثلًا) بيفتح خطوات التثبيت اليدوية.
export default function InstallButton() {
  const { installable, installed, hint, promptInstall } = usePwa();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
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
        <span aria-hidden="true">⬇️</span>
        <span>{t("pwa_install")}</span>
      </button>
      {open && (
        <div className="scrim" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="grab" />
            <div className="head"><div><h2>{t("pwa_install_t")}</h2><div className="mute">{t("pwa_install_s")}</div></div><button className="close" onClick={() => setOpen(false)} aria-label={t("close")}>✕</button></div>
            <div className="body">
              <div className="pwa-steps">
                {hint === "ios"
                  ? <p>{t("pwa_ios_hint")}</p>
                  : <p>{t("pwa_other_hint")}</p>}
              </div>
              <button className="btn" onClick={() => setOpen(false)}>{t("done")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
