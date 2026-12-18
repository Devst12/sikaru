"use client";

import Link from "next/link";
import NextImage from "next/image";
import { memo, useEffect, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent } from "react";
import { recordActivityResult } from "@/app/engine/progress";
import { showWrongAnswerFeedback } from "@/app/engine/wrong-answer-feedback";
import { ActivityResult } from "@/app/activity-result";

type PieceId = string;
type Piece = { id: PieceId; name: string; viewBox: string; path: string };
type Point = { x: number; y: number };
type Curve = { start: Point; first: Point; second: Point; end: Point };
type PieceCount = 3 | 4 | 6 | 12;
type SavedPuzzle = { photo: string; seed: number; pieceCount: PieceCount; order: PieceId[]; placed: PieceId[]; selected: PieceId | null };

const PHOTO_STORAGE_KEY = "sikaru-photo-shape-puzzle-photo-v4";
const PROGRESS_STORAGE_KEY = "sikaru-photo-shape-puzzle-progress-v4";
export function createPieces(seed: number, pieceCount: PieceCount): Piece[] {
  let state = seed >>> 0;
  const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  if (pieceCount === 3) {
    const easyPieces = [
      { name: "Triangle 1", viewBox: "0 0 300 400", path: "M 0 0 L 300 0 L 300 400 Z" },
      { name: "Triangle 2", viewBox: "0 0 300 400", path: "M 0 0 L 0 400 L 300 400 Z" },
      { name: "Rectangle", viewBox: "300 0 300 400", path: "M 300 0 L 600 0 L 600 400 L 300 400 Z" },
    ];
    return easyPieces.map((piece, index) => ({ ...piece, id: `piece-${index}` }));
  }
  const columns = pieceCount === 4 ? 2 : pieceCount === 12 ? 4 : 3;
  const rows = pieceCount === 12 ? 3 : 2;
  const totalPieces = pieceCount;
  const edges = new Map<string, Curve[]>();
  const edgePath = (start: Point, end: Point, startId: string, endId: string, outer: boolean) => {
    const key = [startId, endId].sort().join(":");
    let curve = edges.get(key);
    if (!curve) {
      if (outer) return `L ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
      const forward = startId < endId;
      const origin = forward ? start : end;
      const finish = forward ? end : start;
      const dx = finish.x - origin.x;
      const dy = finish.y - origin.y;
      const length = Math.hypot(dx, dy) || 1;
      const direction = random() < 0.5 ? -1 : 1;
      const depth = (28 + random() * 8) / length;
      const pointAt = (t: number, bulge: number): Point => ({
        x: origin.x + dx * t - dy * bulge * direction * depth,
        y: origin.y + dy * t + dx * bulge * direction * depth,
      });
      const makeCurve = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]): Curve => ({
        start: pointAt(a[0], a[1]), first: pointAt(b[0], b[1]), second: pointAt(c[0], c[1]), end: pointAt(d[0], d[1]),
      });
      curve = [
        makeCurve([.32, 0], [.34, 0], [.35, .3], [.41, .3]),
        makeCurve([.41, .3], [.43, .3], [.42, 1], [.5, 1]),
        makeCurve([.5, 1], [.58, 1], [.57, .3], [.59, .3]),
        makeCurve([.59, .3], [.65, .3], [.66, 0], [.68, 0]),
      ];
      edges.set(key, curve);
    }
    const forward = startId < endId;
    const ordered = forward ? curve : [...curve].reverse().map((segment) => ({ start: segment.end, first: segment.second, second: segment.first, end: segment.start }));
    // Keep the straight lead-in and lead-out in the piece's traversal direction.
    // Reversing both here sends them to the wrong corners and creates diagonal cuts.
    const line = `L ${pointAlong(start, end, .32)} `;
    return `${line}${ordered.map((segment) => `C ${formatPoint(segment.first)} ${formatPoint(segment.second)} ${formatPoint(segment.end)}`).join(" ")} L ${formatPoint(end)}`;
  };
  return Array.from({ length: totalPieces }, (_, index) => {
    const row = Math.floor(index / columns);
    const col = index % columns;
    const width = 600 / columns;
    const height = 400 / rows;
    const corners = [{ x: col * width, y: row * height }, { x: (col + 1) * width, y: row * height }, { x: (col + 1) * width, y: (row + 1) * height }, { x: col * width, y: (row + 1) * height }];
    const ids = [`${row},${col}`, `${row},${col + 1}`, `${row + 1},${col + 1}`, `${row + 1},${col}`];
    const edgePaths = corners.map((corner, side) => {
      const nextSide = (side + 1) % 4;
      const next = corners[nextSide];
      const startRow = Number(ids[side].split(",")[0]);
      const startCol = Number(ids[side].split(",")[1]);
      const endRow = Number(ids[nextSide].split(",")[0]);
      const outer = startRow === endRow ? startRow === 0 || startRow === rows : startCol === 0 || startCol === columns;
      return edgePath(corner, next, ids[side], ids[nextSide], outer);
    });
    const minX = Math.max(0, Math.floor(col * width - 38));
    const minY = Math.max(0, Math.floor(row * height - 38));
    const maxX = Math.min(600, Math.ceil((col + 1) * width + 38));
    const maxY = Math.min(400, Math.ceil((row + 1) * height + 38));
    const path = `M ${formatPoint(corners[0])} ${edgePaths.join(" ")} Z`;
    return { id: `piece-${index}`, name: `Jigsaw piece ${index + 1}`, viewBox: `${minX} ${minY} ${maxX - minX} ${maxY - minY}`, path };
  });
}

function formatPoint(point: Point): string { return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`; }
function pointAlong(start: Point, end: Point, amount: number): string { return formatPoint({ x: start.x + (end.x - start.x) * amount, y: start.y + (end.y - start.y) * amount }); }
function newPuzzleSeed(): number {
  const value = new Uint32Array(1);
  window.crypto.getRandomValues(value);
  return value[0] ?? 0;
}

function shufflePieces(pieces: Piece[]): PieceId[] {
  const shuffled = pieces.map((piece) => piece.id);
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function readSavedProgress(value: string | null): Omit<SavedPuzzle, "photo"> | null {
  if (!value) return null;
  try {
    const saved = JSON.parse(value) as Partial<Omit<SavedPuzzle, "photo">>;
    if (typeof saved.seed !== "number" || !Number.isInteger(saved.seed) || ![3, 4, 6, 12].includes(saved.pieceCount as number) || !Array.isArray(saved.order)) return null;
    const pieceCount = saved.pieceCount as PieceCount;
    if (saved.order.length !== pieceCount) return null;
    const ids = createPieces(saved.seed, pieceCount).map((piece) => piece.id);
    if (!saved.order.every((id) => ids.includes(id as string)) || new Set(saved.order).size !== pieceCount) return null;
    if (!Array.isArray(saved.placed) || !saved.placed.every((id) => ids.includes(id as string))) return null;
    return {
      seed: saved.seed,
      pieceCount,
      order: saved.order as PieceId[],
      placed: [...new Set(saved.placed)],
      selected: saved.selected === null || ids.includes(saved.selected as string) ? saved.selected as PieceId | null : null,
    };
  } catch {
    return null;
  }
}

function preparePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const sourceUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 600;
      canvas.height = 400;
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(sourceUrl);
        reject(new Error("Could not prepare this photo."));
        return;
      }
      const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
      URL.revokeObjectURL(sourceUrl);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    image.onerror = () => {
      URL.revokeObjectURL(sourceUrl);
      reject(new Error("That photo could not be opened. Try another one."));
    };
    image.src = sourceUrl;
  });
}

const PieceImage = memo(function PieceImage({ piece, photo, clipId }: { piece: Piece; photo: string; clipId: string }) {
  return (
    <svg viewBox={piece.viewBox} role="img" aria-label={`${piece.name} photo piece`}>
      <defs>
        <clipPath id={clipId} clipPathUnits="userSpaceOnUse"><path d={piece.path} /></clipPath>
      </defs>
      <image href={photo} x="0" y="0" width="600" height="400" preserveAspectRatio="none" clipPath={`url(#${clipId})`} />
      <path className="photo-piece-outline" d={piece.path} />
    </svg>
  );
});

export function PhotoPuzzleActivity() {
  const [ready, setReady] = useState(false);
  const [photo, setPhoto] = useState("");
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const [pieceCount, setPieceCount] = useState<PieceCount>(3);
  const [order, setOrder] = useState<PieceId[]>([]);
  const [placed, setPlaced] = useState<PieceId[]>([]);
  const [selected, setSelected] = useState<PieceId | null>(null);
  const [dragging, setDragging] = useState<PieceId | null>(null);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const pieces = createPieces(seed, pieceCount);

  useEffect(() => {
    try {
      const savedPhoto = window.localStorage.getItem(PHOTO_STORAGE_KEY);
      const savedProgress = readSavedProgress(window.localStorage.getItem(PROGRESS_STORAGE_KEY));
      if (savedPhoto?.startsWith("data:image/") && savedProgress) {
        window.setTimeout(() => {
          setPhoto(savedPhoto);
          setSeed(savedProgress.seed);
          setPieceCount(savedProgress.pieceCount);
          setOrder(savedProgress.order);
          setPlaced(savedProgress.placed);
          setSelected(savedProgress.selected);
        }, 0);
      } else if (savedPhoto?.startsWith("data:image/")) {
        window.setTimeout(() => {
          setPhoto(savedPhoto);
          const nextSeed = newPuzzleSeed();
          setSeed(nextSeed);
          setOrder(shufflePieces(createPieces(nextSeed, 3)));
          setPlaced([]);
          setSelected(null);
        }, 0);
      }
    } catch {
      window.setTimeout(() => setMessage("This device could not restore the saved puzzle."), 0);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready || !photo) return;
    try {
      if (window.localStorage.getItem(PHOTO_STORAGE_KEY) !== photo) {
        window.localStorage.setItem(PHOTO_STORAGE_KEY, photo);
      }
    } catch {
      window.setTimeout(() => setMessage("This photo puzzle could not be saved on this device."), 0);
    }
  }, [photo, ready]);

  useEffect(() => {
    if (!ready || order.length !== pieceCount) return;
    try {
      const progress: Omit<SavedPuzzle, "photo"> = { seed, pieceCount, order, placed, selected };
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      window.setTimeout(() => setMessage("The puzzle progress could not be saved on this device."), 0);
    }
  }, [seed, pieceCount, order, placed, selected, ready]);

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage("Choose a picture to make your puzzle.");
      return;
    }
    setBusy(true);
    setMessage("Getting your picture ready…");
    try {
      const prepared = await preparePhoto(file);
      const nextSeed = newPuzzleSeed();
      const nextOrder = shufflePieces(createPieces(nextSeed, pieceCount));
      setPhoto(prepared);
      setSeed(nextSeed);
      setOrder(nextOrder);
      setPlaced([]);
      setSelected(null);
      setMessage("Drag a piece onto the matching jigsaw space.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not open that picture.");
    } finally {
      setBusy(false);
    }
  }

  function placePiece(target: PieceId, pieceId = selected) {
    if (placed.includes(target)) return;
    if (!pieceId) {
      setMessage("Choose a piece first.");
      return;
    }
    if (pieceId !== target) {
      showWrongAnswerFeedback();
      setMessage("That piece does not fit this shape. Try another spot.");
      return;
    }
    const nextPlaced = [...placed, pieceId];
    if (nextPlaced.length === pieceCount) recordActivityResult("puzzle-photo", 3);
    setPlaced(nextPlaced);
    setSelected(null);
    setMessage(nextPlaced.length === pieceCount ? "You put the whole picture back together!" : "It fits! Find the next shape.");
  }

  function startPieceDrag(event: PointerEvent<HTMLButtonElement>, pieceId: PieceId) {
    if (complete) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(pieceId);
    setSelected(pieceId);
    setDragPosition({ x: event.clientX, y: event.clientY });
    setMessage("Drag the piece onto its matching jigsaw space.");
  }

  function movePieceDrag(event: PointerEvent<HTMLElement>) {
    if (dragging) setDragPosition({ x: event.clientX, y: event.clientY });
  }

  function endPieceDrag(event: PointerEvent<HTMLElement>) {
    if (!dragging) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<SVGElement>("[data-piece-target]");
    const targetId = target?.dataset.pieceTarget;
    if (targetId) placePiece(targetId, dragging);
    else setMessage("Drop the piece onto a matching jigsaw space.");
    setDragging(null);
  }

  function handleSlotKey(event: KeyboardEvent<SVGPathElement>, target: PieceId) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      placePiece(target);
    }
  }

  function mixPieces() {
    const nextSeed = newPuzzleSeed();
    setSeed(nextSeed);
    setOrder(shufflePieces(createPieces(nextSeed, pieceCount)));
    setPlaced([]);
    setSelected(null);
    setMessage("The pieces are mixed. Let’s put the picture together again.");
  }

  function choosePieceCount(nextCount: PieceCount) {
    setPieceCount(nextCount);
    if (!photo) return;
    const nextSeed = newPuzzleSeed();
    setSeed(nextSeed);
    setOrder(shufflePieces(createPieces(nextSeed, nextCount)));
    setPlaced([]);
    setSelected(null);
    setMessage(`${nextCount}-piece puzzle ready. Drag pieces into their matching spaces.`);
  }

  const complete = placed.length === pieceCount;

  return (
    <main className="activity-shell puzzle-activity photo-puzzle-activity" onPointerMove={movePieceDrag} onPointerUp={endPieceDrag} onPointerCancel={() => setDragging(null)}>
      <header className="activity-header">
        <Link className="back-link" href="/puzzles" aria-label="Back to puzzles">←</Link>
        <div><span className="activity-eyebrow">PUZZLES · PICTURE PUZZLE</span><h1>Put the picture together</h1></div>
        {photo && <label className="photo-change-button">New photo<input type="file" accept="image/*" onChange={choosePhoto} disabled={busy} /></label>}
      </header>

      <nav className="photo-difficulty-selector" aria-label="Choose puzzle difficulty">
        {([3, 4, 6, 12] as const).map((count, index) => <button className={pieceCount === count ? "selected" : ""} key={count} onClick={() => choosePieceCount(count)} aria-pressed={pieceCount === count}>
          <strong>{["Easy", "Medium", "Hard", "Challenge"][index]}</strong><small>{count === 3 ? "2 triangles · 1 rectangle" : `${count} jigsaw pieces`}</small>
        </button>)}
      </nav>

      {!ready ? <div className="photo-puzzle-loading" aria-live="polite">Loading your puzzle…</div> : !photo ? (
        <section className="photo-puzzle-empty">
          <div className="photo-puzzle-shape-icons" aria-hidden="true"><span>△</span><span>◇</span><span>▽</span></div>
          <h2>Make a picture puzzle</h2>
          <p>Choose a photo to make the {pieceCount === 3 ? "easy triangle-and-rectangle" : `${pieceCount}-piece jigsaw`} puzzle.</p>
          <label className={`photo-upload-button ${busy ? "disabled" : ""}`}>
            {busy ? "Preparing photo…" : "Choose a photo"}
            <input type="file" accept="image/*" onChange={choosePhoto} disabled={busy} />
          </label>
          <small>Your picture and puzzle progress stay on this device.</small>
        </section>
      ) : (
        <>
          {complete ? <ActivityResult
            title="Picture puzzle solved!"
            message={`Three stars! You fitted all ${pieceCount} pieces.`}
            messageNepali={`तीन तारा! तपाईंले सबै ${pieceCount} टुक्रा मिलाउनुभयो।`}
            retryLabel="Play again · फेरि खेलौँ"
            nextLabel="Next challenge · अर्को"
            onRetry={mixPieces}
            onNext={() => choosePieceCount(pieceCount === 3 ? 4 : pieceCount === 4 ? 6 : pieceCount === 6 ? 12 : 3)}
          >
            <NextImage className="activity-result-art" src={photo} alt="Your completed picture puzzle" width={600} height={400} unoptimized />
          </ActivityResult> : <>
            <div className="puzzle-prompt photo-puzzle-prompt"><span aria-hidden="true">🧩</span><p>{selected ? "Drag this piece onto its matching jigsaw space." : "Drag a piece onto the matching jigsaw space."}</p></div>
            <section className="photo-puzzle-workspace" aria-label="Photo shape puzzle">
              <div className="photo-puzzle-canvas-wrap">
                <svg className="photo-puzzle-canvas" viewBox="0 0 600 400" aria-label="Puzzle picture and shape slots">
                  <defs>{pieces.map((piece) => <clipPath id={`board-clip-${piece.id}`} clipPathUnits="userSpaceOnUse" key={piece.id}><path d={piece.path} /></clipPath>)}</defs>
                  {pieces.map((piece) => <g key={piece.id}>
                    {placed.includes(piece.id) && <image className="photo-piece-on-board" href={photo} x="0" y="0" width="600" height="400" preserveAspectRatio="none" clipPath={`url(#board-clip-${piece.id})`} />}
                    <path
                      className={`photo-puzzle-slot ${placed.includes(piece.id) ? "filled" : ""} ${selected === piece.id ? "targeted" : ""}`}
                      d={piece.path}
                      data-piece-target={piece.id}
                      fill="transparent"
                      fillOpacity={0}
                      strokeDasharray={placed.includes(piece.id) ? "none" : "3 4"}
                      role="button"
                      tabIndex={placed.includes(piece.id) ? -1 : 0}
                      aria-label={`${placed.includes(piece.id) ? "Completed" : "Empty"} ${piece.name} piece spot`}
                      onKeyDown={(event) => handleSlotKey(event, piece.id)}
                    />
                  </g>)}
                </svg>
              </div>

              <aside className="photo-puzzle-sidepanel">
                <div className="photo-reference-card">
                  <h2>Reference picture</h2>
                  <NextImage className="photo-reference-image" src={photo} alt="Picture to rebuild" width={600} height={400} unoptimized />
                </div>
                <div className="photo-piece-tray" aria-label="Puzzle pieces">
                  {order.filter((pieceId) => !placed.includes(pieceId)).map((pieceId) => {
                    const piece = pieces.find((item) => item.id === pieceId)!;
                    return <button
                      className={`photo-piece-card ${selected === piece.id ? "selected" : ""}`}
                      key={piece.id}
                      onPointerDown={(event) => startPieceDrag(event, piece.id)}
                      onClick={() => { if (!dragging) { setSelected(selected === piece.id ? null : piece.id); setMessage("Drag the selected piece onto its matching jigsaw space."); } }}
                      aria-label={`${piece.name} photo piece`}
                      aria-pressed={selected === piece.id}
                    ><PieceImage piece={piece} photo={photo} clipId={`tray-clip-${piece.id}`} /><small>{piece.name}</small></button>;
                  })}
                </div>
              </aside>
            </section>
            {dragging && <div className="photo-drag-ghost" style={{ left: dragPosition.x, top: dragPosition.y }} aria-hidden="true"><PieceImage piece={pieces.find((piece) => piece.id === dragging)!} photo={photo} clipId="photo-drag-clip" /></div>}
          </>}
        </>
      )}

      {message && !complete && <p className="photo-puzzle-message" role="status">{message}</p>}
    <nav className="activity-home-nav"><Link className="home-return" href="/">Go to the home page</Link></nav>
</main>
  );
}
