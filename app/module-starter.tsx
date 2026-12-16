import Link from "next/link";
import Image from "next/image";

type ModuleStarterProps = {
  title: string;
  english: string;
  icon: string;
  accent: "math" | "puzzle" | "trace";
  foundation: string;
  steps: [string, string, string];
  activities: { href: string; title: string; description: string; icon: string }[];
};

export function ModuleStarter({ title, english, icon, accent, foundation, steps, activities }: ModuleStarterProps) {
  return (
    <main className={`module-shell ${accent}-module`}>
      <header className="module-header">
        <Link className="back-link" href="/" aria-label="Back to learning garden">←</Link>
        <Link className="brand" href="/" aria-label="Sikaru home"><Image className="brand-logo" src="/logo.png" width={816} height={816} alt="" /></Link>
        <span className="module-header-label">LET’S LEARN</span>
      </header>
      <section className={`module-welcome ${accent}`}>
        <div className="module-welcome-icon" aria-hidden="true">{icon}</div>
        <p className="section-kicker">{english.toUpperCase()} GARDEN</p>
        <h1>{title} <span>{english}</span></h1>
        <p>{foundation}</p>
      </section>
      <section className="learning-path" aria-label="Our learning steps">
        {steps.map((step, index) => (
          <div className="path-step" key={step}>
            <span className="path-number">{index + 1}</span>
            <strong>{step}</strong>
            {index < steps.length - 1 && <span className="path-connector" aria-hidden="true">······›</span>}
          </div>
        ))}
      </section>
      <section className="module-activities" aria-label={`${english} activities`}>
        {activities.map((activity) => (
          <Link className="module-activity-card" href={activity.href} key={activity.href}>
            <span className="module-activity-icon" aria-hidden="true">{activity.icon}</span>
            <span className="module-activity-copy"><strong>{activity.title}</strong><small>{activity.description}</small></span>
            <span className="module-activity-arrow" aria-hidden="true">→</span>
          </Link>
        ))}
      </section>
      <footer className="module-footer">
        <Link className="home-return" href="/">Go to the home page</Link>
        सबल जग बलियो जग <span>·</span> A strong foundation for every little learner</footer>
    </main>
  );
}
