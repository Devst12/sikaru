import Link from "next/link";
import { ModuleStarter } from "../../module-starter";
import { PuzzleLevelPicker } from "./puzzle-level-picker";

export default function PuzzleLevelsPage() {
  return <main>
    <ModuleStarter title="खेलौँ" english="Puzzle levels" icon="🧩" accent="puzzle" foundation="Start by matching, then sort, spot patterns, fit shapes, and build a picture." steps={["Match", "Notice", "Make"]} activities={[]} />
    <PuzzleLevelPicker />
    <Link className="level-return-link" href="/puzzles">Back to puzzle garden</Link>
  </main>;
}
