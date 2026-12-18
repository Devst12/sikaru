"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/service-worker.js", { scope: "/" })
      .catch((error: unknown) => console.error("[pwa] Service worker registration failed", error));

    const openCachedPage = (event: MouseEvent) => {
      if (navigator.onLine || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.origin !== window.location.origin || anchor.target && anchor.target !== "_self" || anchor.hasAttribute("download")) return;
      event.preventDefault();
      window.location.assign(anchor.href);
    };
    document.addEventListener("click", openCachedPage, true);
    return () => document.removeEventListener("click", openCachedPage, true);
  }, []);

  return null;
}
