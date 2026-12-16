import { ModuleStarter } from "../module-starter";

export default function PuzzlesPage() {
  return <ModuleStarter title="खेलौँ" english="Puzzles" icon="🧩" accent="puzzle" foundation="Look closely, find patterns, and put pictures back together." steps={["Choose", "Explore", "Make"]} activities={[
    { href: "/puzzles/levels", title: "Puzzle levels", description: "Find shapes, sort, spot patterns, and build.", icon: "🪜" },
    { href: "/puzzles/photo", title: "Picture puzzle", description: "Choose an easy, medium, or hard photo puzzle.", icon: "🖼️" },
  ]} />;
}
