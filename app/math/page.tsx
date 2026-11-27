import { ModuleStarter } from "../module-starter";

export default function MathPage() {
  return <ModuleStarter title="गणित" english="Math" icon="🍊" accent="math" foundation="We start with real things you can see and count. Then we build the idea together." steps={["See it", "Build it", "Solve it"]} activities={[
    { href: "/math/counting", title: "Count the fruit", description: "Watch, collect, and count together.", icon: "🍓" },
    { href: "/math/addition", title: "Groups and sharing", description: "Add, take away, make groups, and share.", icon: "🔵" },
  ]} />;
}
