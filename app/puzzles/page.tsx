import { ModuleStarter } from "../module-starter";

export default function PuzzlesPage() {
  return <ModuleStarter title="खेलौँ" english="Puzzles" icon="🧩" accent="puzzle" foundation="Look closely, find what belongs together, and put pictures back in place." steps={["Choose", "Match", "Make"]} activities={[
    { href: "/puzzles/levels", title: "Puzzle levels", description: "Match, sort, find patterns, and build with shapes.", icon: "🪜" },
    { href: "/puzzles/match", title: "Drag to match", description: "Drag each shape onto the shadow that matches.", icon: "🔷" },
    { href: "/puzzles/photo", title: "Picture puzzle", description: "Build a six-piece puzzle from a photo.", icon: "🖼️" },
  ]} />;
}
