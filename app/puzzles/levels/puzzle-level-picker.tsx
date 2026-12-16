"use client";

import Link from "next/link";
import { useLearnerProgress } from "@/app/engine/progress";

const descriptions = [
  "Find the circle.", "Find the triangle.", "Sort by color.", "Sort by size.",
  "Finish the repeating pattern.", "Spot what repeats.", "Find the square.", "Find the diamond.",
  "Build a little house.", "Build the rocket.", "Keep the pattern going.", "Find the star.",
  "Build a boat.", "Finish the shape train.",
];

export function PuzzleLevelPicker() {
  const progress = useLearnerProgress();

  return <section className="module-activities puzzle-level-picker" aria-label="Puzzle levels">
    {descriptions.map((description, index) => {
      const level = index + 1;
      const completed = Boolean(progress[`puzzle-level-${level}`]?.attempts);
      const unlocked = level === 1 || Boolean(progress[`puzzle-level-${level - 1}`]?.attempts);
      const card = <>
        <span className="module-activity-icon" aria-hidden="true">{completed ? "✓" : unlocked ? "🧩" : "🔒"}</span>
        <span className="module-activity-copy"><strong>Level {level}</strong><small>{description}{completed ? " · Complete" : ""}</small></span>
        <span className="module-activity-arrow" aria-hidden="true">{unlocked ? "→" : "· · ·"}</span>
      </>;

      return unlocked
        ? <Link className="module-activity-card" href={`/puzzles/level/${level}`} key={level}>{card}</Link>
        : <div className="module-activity-card puzzle-level-locked" aria-disabled="true" key={level}>{card}</div>;
    })}
  </section>;
}
