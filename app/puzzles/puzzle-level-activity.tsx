"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { recordActivityResult, useLearnerProgress } from "@/app/engine/progress";

type ShapeId = "circle" | "triangle" | "square" | "star" | "diamond";
type Shape = { id: ShapeId; glyph: string; label: string; color: "blue" | "orange"; size: "big" | "small" };
type PuzzleMode = "sortColor" | "sortSize" | "pattern" | "fit" | "build";
type PuzzleLevel = { title: string; instruction: string; mode: PuzzleMode; pattern?: ShapeId[]; fit?: ShapeId; pieces?: ShapeId[] };

const SHAPES: Shape[] = [
  { id: "circle", glyph: "●", label: "circle", color: "blue", size: "big" },
  { id: "triangle", glyph: "▲", label: "triangle", color: "orange", size: "small" },
  { id: "square", glyph: "■", label: "square", color: "blue", size: "small" },
  { id: "star", glyph: "★", label: "star", color: "orange", size: "big" },
  { id: "diamond", glyph: "◆", label: "diamond", color: "blue", size: "big" },
];

const LEVELS: PuzzleLevel[] = [
  { title: "Find the circle", instruction: "Choose the shape that matches the outline clue.", mode: "fit", fit: "circle" },
  { title: "Find the triangle", instruction: "Look at the corners. Which shape fits?", mode: "fit", fit: "triangle" },
  { title: "Sort by color", instruction: "Choose a shape, then put it with its color friends.", mode: "sortColor" },
  { title: "Sort by size", instruction: "Put each shape with the big or small friends.", mode: "sortSize" },
  { title: "Finish the pattern", instruction: "Look at the shapes. Which one comes next?", mode: "pattern", pattern: ["circle", "triangle", "circle", "triangle", "circle"] },
  { title: "Spot what repeats", instruction: "Look carefully at the repeating shape pattern.", mode: "pattern", pattern: ["star", "star", "diamond", "star", "star", "diamond", "star"] },
  { title: "Find the square", instruction: "Choose the shape with four equal sides.", mode: "fit", fit: "square" },
  { title: "Find the diamond", instruction: "Turn the shape in your mind. Which one fits?", mode: "fit", fit: "diamond" },
  { title: "Build a little house", instruction: "Put the triangle roof and square body in place.", mode: "build", pieces: ["triangle", "square"] },
  { title: "Build the rocket", instruction: "Place every shape piece to finish the rocket.", mode: "build", pieces: ["triangle", "square", "circle", "triangle"] },
  { title: "Keep the pattern going", instruction: "Look for the three-shape repeat.", mode: "pattern", pattern: ["circle", "square", "star", "circle", "square", "star", "circle"] },
  { title: "Find the star", instruction: "Choose the star from the shape friends.", mode: "fit", fit: "star" },
  { title: "Build a boat", instruction: "Put the sail, boat, and window in place.", mode: "build", pieces: ["triangle", "square", "circle"] },
  { title: "Finish the shape train", instruction: "Which shape comes next in the train?", mode: "pattern", pattern: ["diamond", "circle", "star", "diamond", "circle", "star", "diamond", "circle"] },
];

function shape(id: ShapeId): Shape {
  return SHAPES.find((item) => item.id === id)!;
}

export function PuzzleLevelActivity({ level }: { level: number }) {
  const progress = useLearnerProgress();
  const [progressReady, setProgressReady] = useState(false);
  const config = LEVELS[level - 1];
  const [selectedShape, setSelectedShape] = useState<ShapeId | null>(null);
  const [sorted, setSorted] = useState<string[]>([]);
  const [sequenceChoice, setSequenceChoice] = useState<ShapeId | null>(null);
  const [built, setBuilt] = useState<(ShapeId | null)[]>(() => config.mode === "build" ? config.pieces!.map(() => null) : []);
  const [message, setMessage] = useState("");
  const [hintOpen, setHintOpen] = useState(false);
  const [teacherOpen, setTeacherOpen] = useState(false);

  useEffect(() => setProgressReady(true), []);

  const unlocked = level === 1 || Boolean(progress[`puzzle-level-${level - 1}`]?.attempts);

  if (!progressReady) {
    return <main className="activity-shell puzzle-activity puzzle-level-activity puzzle-gate" aria-live="polite">
      <p>Checking this puzzle level…</p>
    </main>;
  }

  if (!unlocked) {
    return <main className="activity-shell puzzle-activity puzzle-level-activity puzzle-gate">
      <header className="activity-header">
        <Link className="back-link" href="/puzzles/levels" aria-label="Back to puzzle levels">←</Link>
        <div><span className="activity-eyebrow">PUZZLE PLAYGROUND</span><h1>Keep exploring this level</h1></div>
      </header>
      <section className="puzzle-level-board" role="status">
        <p>Finish the previous puzzle together to open this one.</p>
        <Link className="primary-action" href="/puzzles/levels">See puzzle levels</Link>
      </section>
    </main>;
  }

  const target = config.fit ? shape(config.fit) : null;
  const complete = config.mode === "sortColor" || config.mode === "sortSize" ? sorted.length === SHAPES.length
      : config.mode === "pattern" ? sequenceChoice === config.pattern!.at(-1)
        : config.mode === "fit" ? selectedShape === config.fit
          : built.length > 0 && built.every((piece, index) => piece === config.pieces![index]);

  function sortInto(bucket: "blue" | "orange" | "big" | "small") {
    if (complete) return;
    if (!selectedShape) {
      setMessage("Choose a shape piece first.");
      return;
    }
    const item = shape(selectedShape);
    const correct = config.mode === "sortColor" ? item.color === bucket : item.size === bucket;
    if (!correct) {
      setMessage("Try looking at its color or size again.");
      return;
    }
    const next = [...sorted, selectedShape];
    setSorted(next);
    setSelectedShape(null);
    setMessage("");
    if (next.length === SHAPES.length) {
      recordActivityResult(`puzzle-level-${level}`, 3);
      setMessage("All the shapes are in the right group!");
    }
  }

  function choosePattern(value: ShapeId) {
    if (complete) return;
    setSequenceChoice(value);
    if (value === config.pattern!.at(-1)) {
      recordActivityResult(`puzzle-level-${level}`, 3);
      setMessage("That keeps the pattern going!");
    } else setMessage("Look at the part that repeats and try once more.");
  }

  function chooseFit(value: ShapeId) {
    if (complete) return;
    setSelectedShape(value);
    if (value === config.fit) {
      recordActivityResult(`puzzle-level-${level}`, 3);
      setMessage("It fits! You found the matching shape.");
    } else setMessage("That shape is different from the outline. Try another.");
  }

  function placePiece(index: number) {
    if (complete) return;
    if (!selectedShape) {
      setMessage("Choose a piece from the tray first.");
      return;
    }
    if (selectedShape !== config.pieces![index]) {
      setMessage("That piece belongs in a different spot.");
      return;
    }
    const next = [...built];
    next[index] = selectedShape;
    setBuilt(next);
    setSelectedShape(null);
    setMessage("");
    if (next.every((piece, pieceIndex) => piece === config.pieces![pieceIndex])) {
      recordActivityResult(`puzzle-level-${level}`, 3);
      setMessage("You built the whole picture!");
    }
  }

  function restart() {
    setSorted([]);
    setSelectedShape(null);
    setSequenceChoice(null);
    setBuilt(config.mode === "build" ? config.pieces!.map(() => null) : []);
    setMessage("");
  }

  return <main className="activity-shell puzzle-activity puzzle-level-activity">
    <header className="activity-header">
      <Link className="back-link" href="/puzzles/levels" aria-label="Back to puzzle levels">←</Link>
      <div><span className="activity-eyebrow">PUZZLE PLAYGROUND · LEVEL {level}</span><h1>{config.title}</h1></div>
      <span className="activity-level">🧩 <span>{level} / {LEVELS.length}</span></span>
    </header>
    <div className="puzzle-prompt"><span aria-hidden="true">🦊</span><p>{config.instruction}</p></div>
    <section className="puzzle-level-board" aria-label={`Puzzle level ${level}`}>
      {(config.mode === "sortColor" || config.mode === "sortSize") && <>
        <div className="puzzle-piece-tray">{SHAPES.filter((item) => !sorted.includes(item.id)).map((item) => <button className={`puzzle-piece-choice ${selectedShape === item.id ? "selected" : ""} ${item.color}`} key={item.id} onClick={() => setSelectedShape(item.id)} aria-pressed={selectedShape === item.id}><span className={item.size}>{item.glyph}</span><small>{item.label}</small></button>)}</div>
        <div className="sort-buckets">
          {(config.mode === "sortColor" ? ["blue", "orange"] as const : ["big", "small"] as const).map((bucket) => <button className="sort-bucket" key={bucket} onClick={() => sortInto(bucket)}><strong>{config.mode === "sortColor" ? bucket === "blue" ? "🔵 Blue" : "🟠 Orange" : bucket === "big" ? "Big" : "Small"}</strong><span>{sorted.filter((id) => config.mode === "sortColor" ? shape(id as ShapeId).color === bucket : shape(id as ShapeId).size === bucket).map((id) => shape(id as ShapeId).glyph).join(" ")}</span></button>)}
        </div>
      </>}

      {config.mode === "pattern" && <>
        <div className="shape-pattern" aria-label="Repeating shape pattern">{config.pattern!.slice(0, -1).map((id, index) => <span key={index}>{shape(id).glyph}</span>)}<strong>{sequenceChoice ? shape(sequenceChoice).glyph : "?"}</strong></div>
        <div className="puzzle-piece-tray pattern-choices">{Array.from(new Set(config.pattern!.slice(-3))).map((id) => <button className="puzzle-piece-choice" key={id} onClick={() => choosePattern(id)} aria-pressed={sequenceChoice === id}><span>{shape(id).glyph}</span><small>{shape(id).label}</small></button>)}</div>
      </>}

      {config.mode === "fit" && target && <>
        <div className="fit-outline" aria-label={`${target.label} outline`}><span>{target.glyph}</span><small>Find this shape</small></div>
        <div className="puzzle-piece-tray fit-choices">{SHAPES.slice(0, level === 7 ? 3 : 5).map((item) => <button className="puzzle-piece-choice" key={item.id} onClick={() => chooseFit(item.id)} aria-pressed={selectedShape === item.id}><span>{item.glyph}</span><small>{item.label}</small></button>)}</div>
      </>}

      {config.mode === "build" && <>
        <div className={`assembly-target assembly-level-${level}`} aria-label="Picture shape piece targets">{built.map((piece, index) => <button className={`assembly-slot slot-${config.pieces![index]} ${piece ? "filled" : ""}`} key={index} onClick={() => placePiece(index)} aria-label={`Place piece ${index + 1}`}><span>{piece ? shape(piece).glyph : "?"}</span></button>)}</div>
        <div className="puzzle-piece-tray">{SHAPES.map((item) => <button className={`puzzle-piece-choice ${selectedShape === item.id ? "selected" : ""}`} key={item.id} onClick={() => setSelectedShape(item.id)} aria-pressed={selectedShape === item.id}><span>{item.glyph}</span><small>{item.label}</small></button>)}</div>
      </>}
      {message && <p className="kind-feedback" role="status">✨ {message}</p>}
    </section>
    <div className="puzzle-level-actions">
      {complete && <button className="primary-action" onClick={restart}>Play again <span aria-hidden="true">↻</span></button>}
      {level > 1 && <Link className="secondary-action puzzle-level-nav" href={`/puzzles/level/${level - 1}`}>Previous</Link>}
      {level < LEVELS.length && (complete
        ? <Link className="primary-action puzzle-level-nav" href={`/puzzles/level/${level + 1}`}>Next level <span aria-hidden="true">→</span></Link>
        : <button className="primary-action puzzle-level-nav" disabled title="Finish this puzzle to unlock the next level">Finish this level to continue</button>)}
    </div>
    <div className="help-row">
      <button className={`help-button ${hintOpen ? "selected" : ""}`} onClick={() => setHintOpen(!hintOpen)}><span>💡</span> Need a hint?</button>
      <button className="help-button" onClick={() => setTeacherOpen(!teacherOpen)}><span>✋</span> Ask your teacher</button>
    </div>
    {(hintOpen || teacherOpen) && <aside className="teacher-note"><strong>{teacherOpen ? "Teacher card · Notice and describe" : "A little look"}</strong><p>{teacherOpen ? "Say: Tell me what you notice about these shapes. Ask: What is the same, and what is different? Mix-up: Encourage the child to describe one feature at a time." : config.mode === "pattern" ? "Look at the shapes that repeat. Point to each one as you say its name." : config.mode === "sortColor" || config.mode === "sortSize" ? "Choose one shape, notice its color or size, then tap the matching group." : "Look at one shape at a time. Notice its corners and curved sides."}</p></aside>}
  <nav className="activity-home-nav"><Link className="home-return" href="/">Go to the home page</Link></nav>
</main>;
}
