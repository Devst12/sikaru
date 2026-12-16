"use client";

import Link from "next/link";
import NextImage from "next/image";
import { memo, useEffect, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from "react";
import { recordActivityResult } from "@/app/engine/progress";

type PieceId = "top" | "bottom" | "upper-left" | "upper-right" | "lower-left" | "lower-right";
type Piece = { id: PieceId; name: string; viewBox: string; points: string };
type SavedPuzzle = { photo: string; order: PieceId[]; placed: PieceId[]; selected: PieceId | null };

const PHOTO_STORAGE_KEY = "sikaru-photo-shape-puzzle-photo-v3";
const PROGRESS_STORAGE_KEY = "sikaru-photo-shape-puzzle-progress-v3";
const PIECES: Piece[] = [
  { id: "top", name: "Triangle", viewBox: "0 0 600 180", points: "0,0 600,0 300,180" },
  { id: "upper-left", name: "Trapezoid", viewBox: "0 0 300 200", points: "0,0 300,180 300,200 0,200" },
  { id: "upper-right", name: "Trapezoid", viewBox: "300 0 300 200", points: "300,180 600,0 600,200 300,200" },
  { id: "lower-left", name: "Trapezoid", viewBox: "0 200 300 200", points: "0,200 300,200 300,220 0,400" },
  { id: "lower-right", name: "Trapezoid", viewBox: "300 200 300 200", points: "300,200 600,200 600,400 300,220" },
  { id: "bottom", name: "Triangle", viewBox: "0 220 600 180", points: "300,220 600,400 0,400" },
];
const PIECE_IDS = PIECES.map((piece) => piece.id);

function shufflePieces(): PieceId[] {
  return [...PIECE_IDS].sort(() => Math.random() - 0.5);
}

function isPieceId(value: unknown): value is PieceId {
  return typeof value === "string" && PIECE_IDS.includes(value as PieceId);
}

function readSavedProgress(value: string | null): Omit<SavedPuzzle, "photo"> | null {
  if (!value) return null;
  try {
    const saved = JSON.parse(value) as Partial<Omit<SavedPuzzle, "photo">>;
    if (!Array.isArray(saved.order) || saved.order.length !== PIECES.length || !saved.order.every(isPieceId)) return null;
    if (new Set(saved.order).size !== PIECES.length) return null;
    if (!Array.isArray(saved.placed) || !saved.placed.every(isPieceId)) return null;
    return {
      order: saved.order,
      placed: [...new Set(saved.placed)],
      selected: saved.selected === null || isPieceId(saved.selected) ? saved.selected : null,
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
        <clipPath id={clipId} clipPathUnits="userSpaceOnUse"><polygon points={piece.points} /></clipPath>
      </defs>
      <image href={photo} x="0" y="0" width="600" height="400" preserveAspectRatio="none" clipPath={`url(#${clipId})`} />
      <polygon className="photo-piece-outline" points={piece.points} />
    </svg>
  );
});

export function PhotoPuzzleActivity() {
  const [ready, setReady] = useState(false);
  const [photo, setPhoto] = useState("");
  const [order, setOrder] = useState<PieceId[]>([]);
  const [placed, setPlaced] = useState<PieceId[]>([]);
  const [selected, setSelected] = useState<PieceId | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const savedPhoto = window.localStorage.getItem(PHOTO_STORAGE_KEY);
      const savedProgress = readSavedProgress(window.localStorage.getItem(PROGRESS_STORAGE_KEY));
      if (savedPhoto?.startsWith("data:image/") && savedProgress) {
        window.setTimeout(() => {
          setPhoto(savedPhoto);
          setOrder(savedProgress.order);
          setPlaced(savedProgress.placed);
          setSelected(savedProgress.selected);
        }, 0);
      } else if (savedPhoto?.startsWith("data:image/")) {
        window.setTimeout(() => {
          setPhoto(savedPhoto);
          setOrder(shufflePieces());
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
    if (!ready || order.length !== PIECES.length) return;
    try {
      const progress: Omit<SavedPuzzle, "photo"> = { order, placed, selected };
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      window.setTimeout(() => setMessage("The puzzle progress could not be saved on this device."), 0);
    }
  }, [order, placed, selected, ready]);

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
      const nextOrder = shufflePieces();
      setPhoto(prepared);
      setOrder(nextOrder);
      setPlaced([]);
      setSelected(null);
      setMessage("Choose a piece, then find its matching shape on the picture.");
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
      setMessage("That piece does not fit this shape. Try another spot.");
      return;
    }
    const nextPlaced = [...placed, pieceId];
    if (nextPlaced.length === PIECES.length) recordActivityResult("puzzle-photo", 3);
    setPlaced(nextPlaced);
    setSelected(null);
    setMessage(nextPlaced.length === PIECES.length ? "You put the whole picture back together!" : "It fits! Find the next shape.");
  }

  function handleDrop(event: DragEvent<SVGPolygonElement>, target: PieceId) {
    event.preventDefault();
    const pieceId = event.dataTransfer.getData("text/plain");
    if (isPieceId(pieceId)) placePiece(target, pieceId);
  }

  function handleSlotKey(event: KeyboardEvent<SVGPolygonElement>, target: PieceId) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      placePiece(target);
    }
  }

  function mixPieces() {
    setOrder(shufflePieces());
    setPlaced([]);
    setSelected(null);
    setMessage("The pieces are mixed. Let’s put the picture together again.");
  }

  const complete = placed.length === PIECES.length;

  return (
    <main className="activity-shell puzzle-activity photo-puzzle-activity">
      <header className="activity-header">
        <Link className="back-link" href="/puzzles" aria-label="Back to puzzles">←</Link>
        <div><span className="activity-eyebrow">PUZZLES · PICTURE PUZZLE</span><h1>Put the picture together</h1></div>
        {photo && <label className="photo-change-button">New photo<input type="file" accept="image/*" onChange={choosePhoto} disabled={busy} /></label>}
      </header>

      {!ready ? <div className="photo-puzzle-loading" aria-live="polite">Loading your puzzle…</div> : !photo ? (
        <section className="photo-puzzle-empty">
          <div className="photo-puzzle-shape-icons" aria-hidden="true"><span>△</span><span>◇</span><span>▽</span></div>
          <h2>Make a picture puzzle</h2>
          <p>Choose a photo. We’ll cut it into six big triangle and trapezoid pieces for you to put back together.</p>
          <label className={`photo-upload-button ${busy ? "disabled" : ""}`}>
            {busy ? "Preparing photo…" : "Choose a photo"}
            <input type="file" accept="image/*" onChange={choosePhoto} disabled={busy} />
          </label>
          <small>Your picture and puzzle progress stay on this device.</small>
        </section>
      ) : (
        <>
          {complete ? <section className="photo-completion-card" aria-live="polite">
            <div className="photo-completion-art">
              <NextImage className="completed-photo" src={photo} alt="Your completed picture puzzle" width={600} height={400} unoptimized />
              <div className="completion-sparkles" aria-hidden="true"><span>★</span><span>✦</span><span>★</span><span>✧</span><span>★</span></div>
              <span className="completion-ribbon">ALL 6 PIECES FIT!</span>
            </div>
            <div className="photo-completion-copy">
              <span className="completion-eyebrow">PUZZLE COMPLETE</span>
              <h2>You did it!</h2>
              <p>You found where every shape belongs. Look at your picture!</p>
              <button className="primary-action" onClick={mixPieces}>Play again <span aria-hidden="true">↻</span></button>
            </div>
          </section> : <>
            <div className="puzzle-prompt photo-puzzle-prompt"><span aria-hidden="true">🧩</span><p>{selected ? "Now tap the matching shape in the picture." : "Choose a piece, then find its matching shape."}</p></div>
            <section className="photo-puzzle-workspace" aria-label="Photo shape puzzle">
              <div className="photo-puzzle-canvas-wrap">
                <svg className="photo-puzzle-canvas" viewBox="0 0 600 400" aria-label="Puzzle picture and shape slots">
                  <defs>{PIECES.map((piece) => <clipPath id={`board-clip-${piece.id}`} clipPathUnits="userSpaceOnUse" key={piece.id}><polygon points={piece.points} /></clipPath>)}</defs>
                  {PIECES.map((piece) => <g key={piece.id}>
                    {placed.includes(piece.id) && <image className="photo-piece-on-board" href={photo} x="0" y="0" width="600" height="400" preserveAspectRatio="none" clipPath={`url(#board-clip-${piece.id})`} />}
                    <polygon
                      className={`photo-puzzle-slot ${placed.includes(piece.id) ? "filled" : ""} ${selected === piece.id ? "targeted" : ""}`}
                      points={piece.points}
                      fill={placed.includes(piece.id) ? "transparent" : "#fff8ec"}
                      fillOpacity={placed.includes(piece.id) ? 0 : 0.58}
                      strokeDasharray={placed.includes(piece.id) ? "none" : "10 8"}
                      role="button"
                      tabIndex={placed.includes(piece.id) ? -1 : 0}
                      aria-label={`${placed.includes(piece.id) ? "Completed" : "Empty"} ${piece.name} piece spot`}
                      onClick={() => placePiece(piece.id)}
                      onKeyDown={(event) => handleSlotKey(event, piece.id)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => handleDrop(event, piece.id)}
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
                    const piece = PIECES.find((item) => item.id === pieceId)!;
                    return <button
                      className={`photo-piece-card ${selected === piece.id ? "selected" : ""}`}
                      key={piece.id}
                      onClick={() => { setSelected(selected === piece.id ? null : piece.id); setMessage("Now tap the matching shape in the picture."); }}
                      draggable
                      onDragStart={(event) => { event.dataTransfer.setData("text/plain", piece.id); setSelected(piece.id); }}
                      aria-label={`${piece.name} photo piece`}
                      aria-pressed={selected === piece.id}
                    ><PieceImage piece={piece} photo={photo} clipId={`tray-clip-${piece.id}`} /><small>{piece.name}</small></button>;
                  })}
                </div>
              </aside>
            </section>
          </>}
        </>
      )}

      {message && !complete && <p className="photo-puzzle-message" role="status">{message}</p>}
    <nav className="activity-home-nav"><Link className="home-return" href="/">Go to the home page</Link></nav>
</main>
  );
}
