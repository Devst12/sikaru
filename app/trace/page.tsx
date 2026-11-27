import { ModuleStarter } from "../module-starter";

export default function TracePage() {
  return <ModuleStarter title="लेखौँ" english="Learn to write" icon="✏️" accent="trace" foundation="Start with simple lines and shapes. Then practice numbers and letters." steps={["Lines", "Shapes", "Letters"]} activities={[
    { href: "/trace/practice", title: "Trace and write", description: "Choose a line, shape, number, or letter to practice.", icon: "✏️" },
  ]} />;
}
