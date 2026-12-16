import Image from "next/image";
import Link from "next/link";
import { PuzzleLevelPicker } from "./puzzle-level-picker";

export default function PuzzleLevelsPage() {
  return <main className="module-shell puzzle-level-shell puzzle-module">
    <header className="module-header">
      <Link className="back-link" href="/puzzles" aria-label="Back to puzzles">←</Link>
      <Link className="brand" href="/" aria-label="Sikaru home"><Image className="brand-logo" src="/logo.png" width={816} height={816} alt="" /></Link>
      <span className="module-header-label">PUZZLES</span>
    </header>
    <section className="puzzle-level-title">
      <h1>Choose a puzzle</h1>
      <p>Pick a level and start playing.</p>
    </section>
    <PuzzleLevelPicker />
    <footer className="puzzle-level-footer">
      <Link className="home-return" href="/">Go to the home page</Link>
    </footer>
  </main>;
}
