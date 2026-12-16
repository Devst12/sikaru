import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import { ProgressSummary } from "./progress-summary";
import s from "./home.module.css";

const modules = [
  {
    href: "/math/addition",
    icon: "🍊",
    title: "गणित",
    english: "Math",
    note: "गनौँ र जोडौँ",
    sample: "२ + ३",
    colors: { "--bg": "#FFE3C2", "--main": "#F9812A", "--deep": "#B9530B" },
  },
  {
    href: "/puzzles",
    icon: "🧩",
    title: "खेलौँ",
    english: "Puzzles",
    note: "हेरौँ र मिलाऔँ",
    sample: "▲ ● ■",
    colors: { "--bg": "#E5DDFF", "--main": "#7C5CE6", "--deep": "#4E33AD" },
  },
  {
    href: "/trace",
    icon: "✏️",
    title: "लेखौँ",
    english: "Trace",
    note: "छोऔँ र लेखौँ",
    sample: "क ख ग",
    colors: { "--bg": "#D4F0DC", "--main": "#2E9E5B", "--deep": "#17673A" },
  },
];

export default function Home() {
  return (
    <main className={s.shell}>
      <header className={s.topbar}>
        <Link className={s.brand} href="/" aria-label="Sikaru home">
          <Image src="/logo.png" width={816} height={816} alt="" priority />
          <span>सिकारु</span>
        </Link>
        <button type="button" className={s.avatar} aria-label="Learner profile">
          🌱
        </button>
      </header>

      <section className={s.hero} aria-labelledby="welcome-title">
        <div className={s.copy}>
          <p className={s.badge}>👋 नमस्ते, साथी!</p>
          <h1 id="welcome-title">
            आज के <span>सिक्ने?</span>
          </h1>
          <p className={s.sub}>What shall we learn today?</p>
        </div>
        <div className={s.art}>
          <Image
            src="/hero.png"
            alt="A teacher and students learning together at a classroom smartboard"
            width={1672}
            height={941}
            sizes="(max-width: 800px) 90vw, 480px"
            priority
          />
        </div>
      </section>

      <nav className={s.grid} aria-label="Choose a game">
        {modules.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className={s.card}
            style={m.colors as CSSProperties}
          >
            <div className={s.stage} aria-hidden="true">
              <span className={s.sample}>{m.sample}</span>
              <span className={s.icon}>{m.icon}</span>
            </div>
            <h2>{m.title}</h2>
            <span className={s.english}>{m.english}</span>
            <p>{m.note}</p>
            <span className={s.play}>
              <span aria-hidden="true">▶</span> सुरु गरौँ
            </span>
          </Link>
        ))}
      </nav>

      <div className={s.progress}>
        <ProgressSummary />
      </div>

      <footer className={s.footer}>🌱 सानो पाइला, ठूलो सिकाइ</footer>
    </main>
  );
}