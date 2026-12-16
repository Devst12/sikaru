import Link from "next/link";
import Image from "next/image";
import { ProgressSummary } from "./progress-summary";

const modules = [
  {
    href: "/math/addition",
    icon: "🍊",
    title: "गणित",
    english: "Math",
    note: "Choose numbers & discover",
    className: "math-card",
  },
  {
    href: "/puzzles",
    icon: "🧩",
    title: "खेलौँ",
    english: "Puzzles",
    note: "Look closely. Find a way.",
    className: "puzzle-card",
  },
  {
    href: "/trace",
    icon: "✏️",
    title: "लेखौँ",
    english: "Trace",
    note: "Start with a simple stroke",
    className: "trace-card",
  },
];

export default function Home() {
  return (
    <main className="home-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Sikaru home">
          <Image className="brand-logo" src="/logo.png" width={816} height={816} alt="" priority />
        </Link>
        <div className="topbar-right">
          <span className="classroom-pill"><span className="live-dot" /> CLASSROOM MODE</span>
          <button className="avatar-button" aria-label="Learner profile">🌱</button>
        </div>
      </header>

      <section className="welcome-grid" aria-labelledby="welcome-title">
        <div className="welcome-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> LEARN A LITTLE. GROW A LOT.</p>
          <h1 id="welcome-title">Big ideas start<br />with <span>little steps.</span></h1>
          <p className="welcome-description">
            Look closely. Try it. Then solve it.<br className="desktop-break" /> Every step builds a strong foundation.
          </p>
        </div>

        <div className="hero-art">
          <Image
            className="hero-image"
            src="/hero.png"
            alt="A teacher and students learning together at a classroom smartboard"
            width={1672}
            height={941}
            sizes="(max-width: 700px) 100vw, (max-width: 1100px) 42vw, 600px"
            priority
          />
        </div>
      </section>

      <section className="learning-section" aria-labelledby="choose-title">
        <div className="section-heading">
          <div>
            <p className="section-kicker">YOUR LEARNING GARDEN</p>
            <h2 id="choose-title">What shall we grow today?</h2>
          </div>
          <span className="section-hint">Pick a game to begin!</span>
        </div>

        <ProgressSummary />

        <div className="module-grid">
          {modules.map((module) => (
            <Link className={`module-card ${module.className}`} href={module.href} key={module.href}>
              <span className="module-icon" aria-hidden="true">{module.icon}</span>
              <div className="module-title-row">
                <h3>{module.title}</h3>
                <span>{module.english}</span>
              </div>
              <p>{module.note}</p>
              <span className="play-prompt">Play together!</span>
            </Link>
          ))}
        </div>
      </section>

      <footer className="home-footer">
        <div className="footer-motto"><span>✿</span>  A strong foundation for every little learner</div>
        <div className="footer-sprinkles" aria-hidden="true"><span>✳</span><span>✦</span><span>✿</span></div>
      </footer>
    </main>
  );
}
