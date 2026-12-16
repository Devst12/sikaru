"use client";

import { useLearnerProgress } from "./engine/progress";

export function ProgressSummary() {
  const progress = useLearnerProgress();
  const activities = Object.values(progress);
  const stars = activities.reduce((total, item) => total + item.bestStars, 0);

  return (
    <aside className="progress-summary" aria-label="Your saved learning progress">
      <span className="progress-summary-copy">
        <strong>Your progress</strong>
        <small>{activities.length ? `${activities.length} activities tried` : "Your stars will grow as you play"}</small>
      </span>
      <span className="progress-summary-stars" aria-label={`${stars} best stars earned`}>
        <span aria-hidden="true">★</span> {stars}
      </span>
    </aside>
  );
}
