import { ModuleStarter } from "../module-starter";

export default function PuzzlesPage() {
  return <ModuleStarter title="खेलौँ" english="Puzzles" icon="🧩" accent="puzzle" foundation="Choose a picture, find its different shape pieces, and put it back together." steps={["Choose", "Match", "Make"]} activityHref="/puzzles/photo" />;
}
