"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { downloadProgressBackup, restoreProgressBackup, useLearnerProgress } from "./engine/progress";

export function ProgressSummary() {
  const progress = useLearnerProgress();
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const activities = Object.values(progress);
  const stars = activities.reduce((total, item) => total + item.bestStars, 0);

  function exportBackup() {
    const data = downloadProgressBackup();
    if (!data) {
      setNotice("Play an activity first to make a progress backup.");
      return;
    }
    const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "sikaru-progress-backup.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Your progress backup is ready.");
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    try {
      const restored = restoreProgressBackup(await file.text());
      setNotice(restored ? "Your saved progress was restored." : "That file is not a Sikaru progress backup.");
    } catch {
      setNotice("That file could not be opened. Choose a Sikaru backup file.");
    }
  }

  return (
    <aside className="progress-summary" aria-label="Your saved learning progress">
      <span className="progress-summary-icon" aria-hidden="true">🌱</span>
      <span className="progress-summary-copy"><strong>Your learning garden</strong><small>{activities.length ? `${activities.length} activities tried` : "Your stars will grow as you play"}</small></span>
      <span className="progress-summary-stars" aria-label={`${stars} best stars earned`}>⭐ {stars}</span>
      <div className="progress-backup-actions">
        <button type="button" onClick={exportBackup}>Save backup</button>
        <button type="button" onClick={() => fileRef.current?.click()}>Restore</button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={importBackup} hidden />
      </div>
      {notice && <span className="progress-backup-notice" role="status">{notice}</span>}
    </aside>
  );
}
