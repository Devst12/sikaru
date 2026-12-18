"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export function InstallButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setShowHelp(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!installPrompt) {
      setShowHelp((open) => !open);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setInstallPrompt(null);
  }

  return <div className="install-area">
    <button type="button" className="install-button" onClick={install} aria-expanded={showHelp}>
      <span aria-hidden="true">⇩</span> {installed ? "Installed" : "Download for offline"}
    </button>
    {showHelp && <aside className="install-help" role="status">
      <strong>Play Sikaru offline</strong>
      <p>Android: open the browser menu and tap “Install app” or “Add to Home screen”.</p>
      <p lang="ne">Android: ब्राउजरको मेनु खोलेर “Install app” वा “Add to Home screen” थिच्नुहोस्।</p>
      <p>iPhone or iPad: tap Share, then “Add to Home Screen”.</p>
      <p lang="ne">iPhone वा iPad मा Share थिचेर “Add to Home Screen” छान्नुहोस्।</p>
      <small>Open Sikaru once while online so the games are ready when you are offline.</small>
    </aside>}
  </div>;
}
