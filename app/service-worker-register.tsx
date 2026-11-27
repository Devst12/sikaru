"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/service-worker.js", { scope: "/" })
      .catch((error: unknown) => console.error("[pwa] Service worker registration failed", error));
  }, []);

  return null;
}
