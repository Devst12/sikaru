"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import bundledPrewriting from "@/content/prewriting.json";
import bundledExtendedTracing from "@/content/trace-extended.json";
import { scoreAttempt, type ScoreResult } from "@/app/engine/scoring/score";
import { recordActivityResult } from "@/app/engine/progress";
import { ActivityResult } from "@/app/activity-result";

type DrawPoint = { x: number; y: number };
type TraceGroup = "prewriting" | "shapes" | "digits" | "letters-ne" | "letters-en";
type TraceSection = "vowels" | "consonants" | "joined-letters";
type PrewritingStroke = { id: string; kind?: string; name: string; glyph: string; path: string; start: DrawPoint; direction: string; group?: TraceGroup; section?: TraceSection; item?: string; step?: number };
type HelpStep = 0 | 1 | 2 | 3 | 4;

const BUILT_IN_STROKES: PrewritingStroke[] = [...bundledPrewriting, ...bundledExtendedTracing];
const TRACE_GROUPS: { id: TraceGroup; label: string }[] = [
  { id: "prewriting", label: "First strokes" },
  { id: "shapes", label: "Shapes" },
  { id: "digits", label: "Numbers 0–9" },
  { id: "letters-ne", label: "Nepali alphabet" },
  { id: "letters-en", label: "English letters" },
];
const NEPALI_SECTIONS: { id: TraceSection; nepali: string; english: string }[] = [
  { id: "vowels", nepali: "स्वर", english: "Vowels" },
  { id: "consonants", nepali: "व्यञ्जन", english: "Consonants" },
  { id: "joined-letters", nepali: "संयुक्त अक्षर", english: "Joined letters" },
];
const NEPALI_CONSONANT_ROWS: { label: string; glyphs: string[] }[] = [
  { label: "क-वर्ग", glyphs: ["क", "ख", "ग", "घ", "ङ"] },
  { label: "च-वर्ग", glyphs: ["च", "छ", "ज", "झ", "ञ"] },
  { label: "ट-वर्ग", glyphs: ["ट", "ठ", "ड", "ढ", "ण"] },
  { label: "त-वर्ग", glyphs: ["त", "थ", "द", "ध", "न"] },
  { label: "प-वर्ग", glyphs: ["प", "फ", "ब", "भ", "म"] },
  { label: "अन्तस्थ", glyphs: ["य", "र", "ल", "व"] },
  { label: "ऊष्म", glyphs: ["श", "ष", "स", "ह"] },
];

function groupFor(stroke: PrewritingStroke): TraceGroup {
  return stroke.group ?? "prewriting";
}

function itemFor(stroke: PrewritingStroke): string {
  return stroke.item ?? stroke.id;
}

function mergeStrokeContent(remoteStrokes: PrewritingStroke[]): PrewritingStroke[] {
  const merged = new Map(BUILT_IN_STROKES.map((stroke) => [stroke.id, stroke]));
  for (const remoteStroke of remoteStrokes) {
    const bundledStroke = merged.get(remoteStroke.id);
    // Nepali letters always come from the bundled file, so old remote strokes cannot mix in.
    if (remoteStroke.group === "letters-ne" || remoteStroke.id.startsWith("ne-")) continue;
    merged.set(remoteStroke.id, bundledStroke ? {
      ...bundledStroke,
      ...remoteStroke,
      group: remoteStroke.group ?? bundledStroke.group,
      section: remoteStroke.section ?? bundledStroke.section,
      item: remoteStroke.item ?? bundledStroke.item,
      step: remoteStroke.step ?? bundledStroke.step,
    } : remoteStroke);
  }
  return [...merged.values()];
}

const HELP_STEPS = ["Watch", "Follow dots", "Trace line", "Try alone", "From memory"] as const;

function traceHeading(stroke: PrewritingStroke, group: TraceGroup): string {
  if (group === "letters-en" || group === "letters-ne") return `Trace the letter ${stroke.glyph}`;
  if (group === "digits") return `Trace the number ${stroke.glyph}`;
  const name = stroke.name.split(" · ")[0].toLowerCase();
  return group === "shapes" ? `Trace the ${name}` : `Practice a ${name}`;
}

function itemLabel(stroke: PrewritingStroke, group: TraceGroup): string {
  if (group === "letters-en" || group === "letters-ne") return `Letter ${stroke.glyph}`;
  if (group === "digits") return `Number ${stroke.glyph}`;
  return stroke.name.split(" · ")[0];
}

// Distances are in drawing units (the paper is 600 x 300).
const REACH = 20; // how close the finger must be to the guide
const PART_DONE = 0.82; // share of a part that must be covered

function distanceToLine(point: DrawPoint, line: DrawPoint[]): number {
  if (line.length === 1) return Math.hypot(point.x - line[0].x, point.y - line[0].y);
  let best = Infinity;
  for (let index = 1; index < line.length; index++) {
    const a = line[index - 1];
    const b = line[index];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy));
  }
  return best;
}

function samplePath(path: SVGPathElement): DrawPoint[] {
  const length = path.getTotalLength();
  const count = Math.max(8, Math.ceil(length / 4));
  return Array.from({ length: count + 1 }, (_, index) => {
    const point = path.getPointAtLength(length * index / count);
    return { x: point.x, y: point.y };
  });
}

// Share of a guide part that has ink on it, using every line drawn so far.
function coverage(part: DrawPoint[], ink: DrawPoint[][]): number {
  return part.filter((point) => ink.some((line) => distanceToLine(point, line) <= REACH)).length / part.length;
}

// Share of the child's ink that stays on the letter. Measured by length, not by pointer speed.
function neatness(ink: DrawPoint[][], parts: DrawPoint[][]): number {
  let total = 0;
  let onLetter = 0;
  for (const line of ink) {
    line.forEach((point, index) => {
      const previous = line[Math.max(0, index - 1)];
      const steps = Math.max(1, Math.ceil(Math.hypot(point.x - previous.x, point.y - previous.y) / 4));
      for (let step = 1; step <= steps; step++) {
        const sample = { x: previous.x + (point.x - previous.x) * step / steps, y: previous.y + (point.y - previous.y) * step / steps };
        total++;
        if (parts.some((part) => distanceToLine(sample, part) <= REACH)) onLetter++;
      }
    });
  }
  return total ? onLetter / total : 0;
}

function scoreInk(ink: DrawPoint[][], parts: DrawPoint[][]): ScoreResult {
  // Both template and child strokes use the same fixed SVG scale. Dividing both
  // axes by 600 preserves the page's geometry while keeping tolerance in [0, 1].
  const normalize = (lines: DrawPoint[][]) => lines.map((line) => line.map((point) => ({
    x: point.x / 600,
    y: point.y / 600,
  })));

  return scoreAttempt(normalize(ink), normalize(parts), { tolerance: REACH / 600 });
}

function toPath(line: DrawPoint[]): string {
  // A single tap is drawn as a round dot.
  const points = line.length === 1 ? [line[0], line[0]] : line;
  if (points.length < 3) {
    return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  }
  const commands = [`M ${points[0].x} ${points[0].y}`];
  for (let index = 1; index < points.length - 1; index++) {
    const point = points[index];
    const next = points[index + 1];
    commands.push(`Q ${point.x} ${point.y} ${(point.x + next.x) / 2} ${(point.y + next.y) / 2}`);
  }
  const last = points[points.length - 1];
  commands.push(`L ${last.x} ${last.y}`);
  return commands.join(" ");
}

// Inline styles, so the guide looks the same whatever the stylesheet says.
const LINE = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round", animation: "none", strokeDashoffset: 0 } as const;
const GUIDE_STYLE = {
  shadow: { ...LINE, stroke: "#e5e7eb", strokeWidth: 22, strokeDasharray: "none", opacity: 1 },
  faint: { ...LINE, stroke: "#e5e7eb", strokeWidth: 22, strokeDasharray: "none", opacity: 0.45 },
  current: { ...LINE, stroke: "#6366f1", strokeWidth: 5, strokeDasharray: "2 11", opacity: 1 },
  done: { ...LINE, stroke: "#bbf7d0", strokeWidth: 22, strokeDasharray: "none", opacity: 1 },
  ink: { ...LINE, stroke: "#1f2937", strokeWidth: 10, strokeDasharray: "none", opacity: 1 },
  demo: { ...LINE, stroke: "#4f46e5", strokeWidth: 12, opacity: 1 },
} as const;

export function StrokeActivity() {
  const [strokes, setStrokes] = useState<PrewritingStroke[]>(BUILT_IN_STROKES);
  const [group, setGroup] = useState<TraceGroup>("prewriting");
  const [selectedItem, setSelectedItem] = useState("standing-line");
  const [ink, setInk] = useState<DrawPoint[][]>([]);
  const [doneParts, setDoneParts] = useState<boolean[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [message, setMessage] = useState("");
  const [hintOpen, setHintOpen] = useState(false);
  const [helpSuggested, setHelpSuggested] = useState(false);
  const [offLineTries, setOffLineTries] = useState(0);
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [helpStep, setHelpStep] = useState<HelpStep>(2);
  const [guideDots, setGuideDots] = useState<DrawPoint[]>([]);
  const [arrow, setArrow] = useState("");
  const [watchKey, setWatchKey] = useState(0);
  const [demo, setDemo] = useState<{ part: number; progress: number; pen: DrawPoint | null }>({ part: 0, progress: 0, pen: null });
  const [contentNotice, setContentNotice] = useState("");
  const [result, setResult] = useState<ScoreResult["stars"] | null>(null);
  const inkRef = useRef<DrawPoint[][]>([]);
  const inkFrameRef = useRef<number | null>(null);
  const partRefs = useRef<(SVGPathElement | null)[]>([]);
  const groupStrokes = strokes.filter((stroke) => groupFor(stroke) === group);
  const items = [...new Map(groupStrokes.map((stroke) => [itemFor(stroke), stroke])).entries()];
  const activeStrokes = groupStrokes.filter((stroke) => itemFor(stroke) === selectedItem)
    .sort((left, right) => (left.step ?? 1) - (right.step ?? 1));
  const partsKey = activeStrokes.map((stroke) => `${stroke.id}:${stroke.path}`).join("|");
  const firstOpen = activeStrokes.findIndex((_, index) => !doneParts[index]);
  const complete = firstOpen === -1 && doneParts.length > 0;
  const currentIndex = firstOpen === -1 ? activeStrokes.length - 1 : firstOpen;
  const selectedStroke = activeStrokes[currentIndex];
  const isLetter = group === "letters-ne" || group === "letters-en";
  const nepaliItemGroups = NEPALI_SECTIONS.map((section) => ({
    ...section,
    items: items.filter(([, stroke]) => stroke.section === section.id),
  })).filter((section) => section.items.length > 0);

  // Numbered dots and the direction arrow for the part being traced.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const guide = partRefs.current[currentIndex];
      if (!guide) return;
      const length = guide.getTotalLength();
      const count = Math.min(6, Math.max(2, Math.floor(length / 50) + 1));
      const at = (distance: number) => guide.getPointAtLength(Math.max(0, Math.min(length, distance)));
      const closed = Math.hypot(at(length).x - at(0).x, at(length).y - at(0).y) < 30;
      setGuideDots(Array.from({ length: count }, (_, index) => {
        const point = at(length * index / (closed ? count : count - 1));
        return { x: point.x, y: point.y };
      }));
      if (length < 30) {
        setArrow("");
        return;
      }
      // The arrow sits part-way along, pointing the way to move.
      const tip = at(length * 0.6);
      const back = at(length * 0.6 - 8);
      const size = Math.hypot(tip.x - back.x, tip.y - back.y) || 1;
      const ux = (tip.x - back.x) / size;
      const uy = (tip.y - back.y) / size;
      const baseX = tip.x - ux * 15;
      const baseY = tip.y - uy * 15;
      setArrow(`${tip.x},${tip.y} ${baseX - uy * 9},${baseY + ux * 9} ${baseX + uy * 9},${baseY - ux * 9}`);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [currentIndex, partsKey]);

  // "Watch" writes the whole letter, one part after another.
  useEffect(() => {
    if (helpStep !== 0) return;
    let frame = 0;
    let part = 0;
    let startedAt: number | null = null;
    const tick = (now: number) => {
      const path = partRefs.current[part];
      if (!path) return;
      if (startedAt === null) startedAt = now + 400; // short pause before each part
      const length = path.getTotalLength();
      const duration = Math.max(500, (length / 150) * 1000);
      const progress = Math.max(0, Math.min(1, (now - startedAt) / duration));
      const pen = path.getPointAtLength(length * progress);
      setDemo({ part, progress, pen: { x: pen.x, y: pen.y } });
      if (progress === 1) {
        if (!partRefs.current[part + 1]) {
          setDemo({ part: part + 1, progress: 0, pen: null });
          return;
        }
        part++;
        startedAt = null;
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [helpStep, watchKey, partsKey]);

  // Clear drawing state after the SVG paths update, before the next visible frame.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (inkFrameRef.current !== null) {
        window.cancelAnimationFrame(inkFrameRef.current);
        inkFrameRef.current = null;
      }
      inkRef.current = [];
      setInk([]);
      setDoneParts([]);
      setResult(null);
      setDrawing(false);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [partsKey]);

  useEffect(() => {
    let active = true;
    void fetch("/api/content?kind=prewriting")
      .then((response) => {
        if (!response.ok) throw new Error("Content request failed");
        return response.json() as Promise<{ items: PrewritingStroke[] }>;
      })
      .then((data) => {
        if (!active || data.items.length === 0) return;
        setStrokes(mergeStrokeContent(data.items));
      })
      .catch(() => {
        console.error("[trace] Content refresh failed; bundled stroke guides are still available.");
        if (active) setContentNotice("We’re using the ready-to-practice stroke guides.");
      });
    return () => { active = false; };
  }, []);

  // Converts screen coordinates to SVG coordinates, even if the SVG is letterboxed.
  function readPoint(event: { clientX: number; clientY: number }, svg: SVGSVGElement): DrawPoint {
    const matrix = svg.getScreenCTM();
    if (!matrix) return { x: 0, y: 0 };
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: point.x, y: point.y };
  }

  function scheduleInkRender() {
    if (inkFrameRef.current !== null) return;
    inkFrameRef.current = window.requestAnimationFrame(() => {
      inkFrameRef.current = null;
      setInk(inkRef.current.map((line) => [...line]));
    });
  }

  function resetAttempt() {
    if (inkFrameRef.current !== null) {
      window.cancelAnimationFrame(inkFrameRef.current);
      inkFrameRef.current = null;
    }
    setDrawing(false);
    inkRef.current = [];
    setInk([]);
    setDoneParts([]);
    setMessage("");
    setResult(null);
    setHelpSuggested(false);
    setOffLineTries(0);
  }

  function readParts(): DrawPoint[][] {
    return activeStrokes.map((_, index) => {
      const path = partRefs.current[index];
      return path ? samplePath(path) : [];
    });
  }

  function startDrawing(event: PointerEvent<SVGSVGElement>) {
    // Ignore extra fingers, and drawing while watching or after the letter is finished.
    if (!event.isPrimary || event.button !== 0 || helpStep === 0 || complete) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // Earlier lines stay on the paper.
    inkRef.current = [...inkRef.current, [readPoint(event.nativeEvent, event.currentTarget)]];
    setInk(inkRef.current.map((line) => [...line]));
    setDrawing(true);
    setMessage("");
  }

  function addPoint(point: DrawPoint) {
    const lines = inkRef.current;
    const activeLine = lines[lines.length - 1];
    if (!activeLine) return;
    const previous = activeLine[activeLine.length - 1];
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 0.75) return;
    activeLine.push(point);
    scheduleInkRender();
  }

  function continueDrawing(event: PointerEvent<SVGSVGElement>) {
    if (!drawing || !event.isPrimary) return;
    const nativeEvent = event.nativeEvent;
    const coalesced = nativeEvent.getCoalescedEvents?.() ?? [];
    const points = coalesced.length ? coalesced : [nativeEvent];
    points.forEach((point) => addPoint(readPoint(point, event.currentTarget)));
  }

  function endDrawing(event: PointerEvent<SVGSVGElement>) {
    if (!drawing || !event.isPrimary) return;
    setDrawing(false);
    addPoint(readPoint(event.nativeEvent, event.currentTarget));
    const parts = readParts();
    // All ink counts, so a part can take several lines, and one line can finish several parts.
    const done = parts.map((part, index) => Boolean(doneParts[index]) || (part.length > 0 && coverage(part, inkRef.current) >= PART_DONE));
    setDoneParts(done);
    if (done.length > 0 && done.every(Boolean)) {
      const stars = Math.max(1, scoreInk(inkRef.current, parts).stars) as ScoreResult["stars"];
      activeStrokes.forEach((stroke) => recordActivityResult(`trace-${stroke.id}`, stars));
      setResult(stars);
      setMessage(stars >= 2
        ? `Lovely! You wrote the whole ${isLetter ? "letter" : "shape"}.`
        : "You finished it. Look at the dots and arrows, then try again.");
      return;
    }
    const gained = done.filter(Boolean).length > doneParts.filter(Boolean).length;
    const lastLine = inkRef.current.slice(-1);
    if (!gained && neatness(lastLine, parts) < 0.5) {
      const tries = offLineTries + 1;
      setOffLineTries(tries);
      setMessage("That’s okay. Start at the green dot and follow the line slowly.");
      if (tries >= 2) {
        setHelpSuggested(true);
        setHintOpen(true);
        setHelpStep((current) => current <= 1 ? current : (current - 1) as HelpStep);
      }
    } else if (gained) setOffLineTries(0);
    else if (!gained) setMessage("Good. Keep going until this part is covered.");
  }

  function undoLine() {
    if (inkRef.current.length === 0) return;
    inkRef.current = inkRef.current.slice(0, -1);
    setInk(inkRef.current.map((line) => [...line]));
    const parts = readParts();
    setDoneParts(parts.map((part) => part.length > 0 && coverage(part, inkRef.current) >= PART_DONE));
    setResult(null);
    setMessage("");
  }

  function cancelDrawing() {
    if (!drawing) return;
    setDrawing(false);
    undoLine();
  }

  function nextItem() {
    const itemIndex = items.findIndex(([item]) => item === selectedItem);
    const next = items[(itemIndex + 1) % items.length];
    if (next) chooseItem(next[0]);
  }

  function changeHelp(step: HelpStep) {
    resetAttempt();
    setHelpStep(step);
  }

  function showHint() {
    if (!hintOpen) setHelpStep((current) => Math.max(1, current - 1) as HelpStep);
    setHintOpen(!hintOpen);
  }

  function chooseItem(item: string) {
    resetAttempt();
    setSelectedItem(item);
    setHelpStep((current) => current === 0 ? 0 : 2);
  }

  function chooseGroup(nextGroup: TraceGroup) {
    const first = strokes.find((stroke) => groupFor(stroke) === nextGroup);
    if (!first) return;
    setGroup(nextGroup);
    chooseItem(itemFor(first));
  }

  const startPoint = guideDots[0] ?? selectedStroke.start;
  const watching = helpStep === 0;
  const demoFinished = watching && demo.part >= activeStrokes.length;
  const showCurrent = !watching && !complete && (helpStep === 1 || helpStep === 2);
  const prompt = helpStep === 0 ? "Watch how it is written." : complete ? "All done!" : helpStep === 1 ? "Start at the green dot. Follow the numbers." : helpStep === 2 ? "Trace the dotted line. Your writing stays on the paper." : helpStep === 3 ? "The shape is faint. Write all of it." : "The shape is hidden. Can you write it?";

  return (
    <main className="activity-shell trace-activity">
      <header className="activity-header">
        <Link className="back-link" href="/" aria-label="Back to home">←</Link>
        <div><span className="activity-eyebrow">TRACE PRACTICE</span><h1>{traceHeading(selectedStroke, group)}</h1></div>
        <span className="activity-level"><span>{complete ? "Finished" : `Part ${(watching ? Math.min(demo.part, activeStrokes.length - 1) : currentIndex) + 1} of ${activeStrokes.length}`}</span></span>
      </header>
      <div className="puzzle-prompt"><span aria-hidden="true">✏️</span><p>{prompt}</p></div>
      <div className="help-row trace-help-row">
        <button className={`help-button hint-icon-button ${hintOpen ? "selected" : ""} ${helpSuggested ? "help-glow" : ""}`} onClick={showHint} aria-label="Need a hint?" title="Need a hint?"><span aria-hidden="true">💡</span></button>
        <button className={`help-button ${teacherOpen ? "selected" : ""}`} onClick={() => setTeacherOpen(!teacherOpen)} aria-expanded={teacherOpen}>Ask your teacher</button>
      </div>
      {(hintOpen || teacherOpen) && <aside className="teacher-note">
        <strong>{teacherOpen ? "Grown-up guide · अभिभावकका लागि" : "A little help · सानो सहयोग"}</strong>
        {teacherOpen ? <><p>Ask: “Where does the line begin?” Invite the child to start at the green dot, move slowly, and celebrate trying. Let them hold the device and draw for themselves.</p><p lang="ne">“रेखा कहाँबाट सुरु हुन्छ?” भनेर सोध्नुहोस्। हरियो बिन्दुबाट बिस्तारै सुरु गर्न दिनुहोस् र प्रयासको प्रशंसा गर्नुहोस्। बच्चालाई आफैँ उपकरण समातेर कोर्न दिनुहोस्।</p></> : <><p>{helpStep <= 1 ? "Touch the green dot, then follow the numbers one by one." : helpStep === 2 ? "Begin at the green dot. Follow the dotted path slowly." : helpStep === 3 ? "Look at the faint shape and draw it from the green dot." : "Think of the shape, then draw it from memory. You can look again any time."}</p><p lang="ne">{helpStep <= 1 ? "हरियो बिन्दु छुनुहोस्, अनि नम्बरहरू पालैपालो पछ्याउनुहोस्।" : helpStep === 2 ? "हरियो बिन्दुबाट सुरु गरेर थोप्लो परेको रेखामा बिस्तारै औँला चलाउनुहोस्।" : helpStep === 3 ? "फिक्का आकार हेरेर हरियो बिन्दुबाट कोर्नुहोस्।" : "आकार सम्झेर कोर्नुहोस्। चाहनुहुँदा फेरि हेर्न सक्नुहुन्छ।"}</p></>}
      </aside>}
      <nav className="trace-curriculum-tabs" aria-label="Choose a tracing collection">
        {TRACE_GROUPS.map((item) => <button className={group === item.id ? "selected" : ""} key={item.id} onClick={() => chooseGroup(item.id)} aria-pressed={group === item.id}>{item.label}</button>)}
      </nav>
      {group === "letters-ne" ? <div className="nepali-letter-groups" aria-label="Nepali letters">
        {nepaliItemGroups.map((section) => <section className="nepali-letter-section" key={section.id}>
          <h2><span lang="ne">{section.nepali}</span><small>{section.english}</small><b>{section.items.length}</b></h2>
          {section.id === "consonants" ? <div className="nepali-consonant-rows">
            {NEPALI_CONSONANT_ROWS.map((row) => <div className="nepali-consonant-row" key={row.label}>
              <h3 lang="ne">{row.label}</h3>
              <div className="nepali-consonant-grid">
                {row.glyphs.map((glyph) => {
                  const choice = section.items.find(([, stroke]) => stroke.glyph === glyph);
                  if (!choice) return null;
                  const [item, stroke] = choice;
                  return <button className={`trace-letter-choice ${item === selectedItem ? "selected" : ""}`} key={item} onClick={() => chooseItem(item)} aria-label={itemLabel(stroke, group)} title={itemLabel(stroke, group)} aria-pressed={item === selectedItem}><span lang="ne">{stroke.glyph}</span></button>;
                })}
              </div>
            </div>)}
          </div> : <div className="nepali-letter-grid">
            {section.items.map(([item, stroke]) => <button className={`trace-letter-choice ${item === selectedItem ? "selected" : ""}`} key={item} onClick={() => chooseItem(item)} aria-label={itemLabel(stroke, group)} title={itemLabel(stroke, group)} aria-pressed={item === selectedItem}><span lang="ne">{stroke.glyph}</span></button>)}
          </div>}
        </section>)}
      </div> : <div className="stroke-picker trace-item-picker" aria-label="Choose a letter, digit, shape, or stroke">
        {items.map(([item, stroke]) => <button className={item === selectedItem ? "selected" : ""} key={item} onClick={() => chooseItem(item)} aria-label={itemLabel(stroke, group)} title={itemLabel(stroke, group)} aria-pressed={item === selectedItem}><span>{stroke.glyph}</span></button>)}
      </div>}
      {contentNotice && <p className="content-notice" role="status">{contentNotice}</p>}
      <div className="paper-wrap">
        <svg
          className="practice-paper"
          viewBox="0 0 600 300"
          role="img"
          aria-label={traceHeading(selectedStroke, group)}
          style={{ touchAction: "none", userSelect: "none" }}
          onPointerDown={startDrawing}
          onPointerMove={continueDrawing}
          onPointerUp={endDrawing}
          onPointerCancel={cancelDrawing}
        >
          <path className="paper-rule" d="M25 75 H575 M25 150 H575 M25 225 H575" />
          {/* Invisible paths used for measuring. */}
          {activeStrokes.map((stroke, index) => <path key={`measure-${stroke.id}`} ref={(node) => { partRefs.current[index] = node; }} d={stroke.path} fill="none" stroke="none" style={{ stroke: "none", fill: "none" }} />)}
          {/* The shape of the whole letter. Finished parts turn green. */}
          {helpStep < 4 && activeStrokes.map((stroke, index) => <path
            key={`shape-${stroke.id}`}
            d={stroke.path}
            style={!watching && doneParts[index] ? GUIDE_STYLE.done : helpStep === 3 ? GUIDE_STYLE.faint : GUIDE_STYLE.shadow}
          />)}
          {showCurrent && <path d={selectedStroke.path} style={GUIDE_STYLE.current} />}
          {watching && activeStrokes.map((stroke, index) => index < demo.part || (index === demo.part && demo.progress > 0) ? <path
            key={`demo-${stroke.id}`}
            d={stroke.path}
            pathLength={1}
            style={{ ...GUIDE_STYLE.demo, strokeDasharray: index < demo.part ? "none" : `${demo.progress} 2` }}
          /> : null)}
          {ink.map((line, index) => <path key={`ink-${index}`} d={toPath(line)} style={GUIDE_STYLE.ink} />)}
          {showCurrent && arrow && <polygon points={arrow} fill="#f97316" />}
          {showCurrent && helpStep === 1 && guideDots.map((point, index) => <g key={`dot-${index}`}>
            <circle cx={point.x} cy={point.y} r="11" fill="#ffffff" stroke="#4f46e5" strokeWidth="2" />
            <text x={point.x} y={point.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#312e81">{index + 1}</text>
          </g>)}
          {/* Green dot: where to start this part. */}
          {!watching && !complete && !drawing && helpStep < 4 && <circle cx={startPoint.x} cy={startPoint.y} r={helpStep === 1 ? 15 : 10} fill={helpStep === 1 ? "none" : "#16a34a"} stroke="#16a34a" strokeWidth="4" />}
          {watching && demo.pen && <circle cx={demo.pen.x} cy={demo.pen.y} r="11" fill="#f97316" stroke="#ffffff" strokeWidth="3" />}
        </svg>
      </div>
      <nav className="trace-ladder" aria-label="Tracing steps">
        {HELP_STEPS.map((step, index) => <button className={helpStep === index ? "active" : ""} key={step} onClick={() => changeHelp(index as HelpStep)} aria-current={helpStep === index ? "step" : undefined}><b>{index + 1}</b><span>{step}</span></button>)}
      </nav>
      {watching && <div className="trace-level-actions">
        <button className="secondary-action" onClick={() => setWatchKey((key) => key + 1)}>Watch again <span aria-hidden="true">↻</span></button>
        <button className="primary-action" onClick={() => changeHelp(2)}>{demoFinished ? "Your turn" : "Skip and try"} <span aria-hidden="true">→</span></button>
      </div>}
      {message && <div className="kind-feedback" role="status"><span aria-hidden="true">{result !== null && result < 2 ? "🌱" : "✨"}</span> {message}{result !== null && <span className="trace-score" aria-label={`${result} stars`}> {"★".repeat(result)}{"☆".repeat(3 - result)}</span>}</div>}
      <div className="trace-actions">
        <button className="secondary-action" onClick={undoLine} disabled={ink.length === 0}>Undo <span aria-hidden="true">↶</span></button>
        <button className="secondary-action" onClick={resetAttempt} disabled={ink.length === 0}>Clear <span aria-hidden="true">↺</span></button>
        <button className="primary-action" onClick={nextItem}>{isLetter ? "Next letter" : "Next"} <span aria-hidden="true">→</span></button>
      </div>
      {complete && result !== null && <ActivityResult
        stars={result}
        title={result === 3 ? "Amazing tracing!" : result === 2 ? "Lovely work!" : "You did it!"}
        message={result === 3 ? "Three stars! Your line stayed close to the path." : result === 2 ? "Two stars! You followed most of the path." : "One star! You finished the shape. Keep practising and it will feel easier."}
        messageNepali={result === 3 ? "तीन तारा! तपाईंको रेखा बाटोमै रह्यो।" : result === 2 ? "दुई तारा! तपाईंले धेरैजसो बाटो पछ्याउनुभयो।" : "एक तारा! तपाईंले आकार पूरा गर्नुभयो। अभ्यास गर्दै जानुहोस्, अझ सजिलो हुनेछ।"}
        onRetry={() => changeHelp(2)}
        onNext={nextItem}
      />}
    <nav className="activity-home-nav"><Link className="home-return" href="/">Go to the home page</Link></nav>
</main>
  );
}
