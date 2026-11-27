"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";

export type MatchPair = { id: string; shape: string; label: string };

export function DragMatchBoard({ pairs, onComplete, labelledBy }: {
  pairs: MatchPair[];
  onComplete: () => void;
  labelledBy?: string;
}) {
  const [matched, setMatched] = useState<string[]>([]);
  const [dragging, setDragging] = useState<MatchPair | null>(null);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [keyboardChoice, setKeyboardChoice] = useState<string | null>(null);
  const [message, setMessage] = useState("Drag each shape to the same shape on the other side.");
  const complete = pairs.length > 0 && matched.length === pairs.length;

  function placeOn(targetId: string) {
    if (complete || matched.includes(targetId)) return;
    const source = dragging?.id ?? keyboardChoice;
    if (!source) {
      setMessage("Pick up a shape first, then drag it to its match.");
      return;
    }
    if (source === targetId) {
      const next = [...matched, targetId];
      setMatched(next);
      setKeyboardChoice(null);
      setMessage(next.length === pairs.length ? "You matched every shape! Great looking." : "That’s a match! Find another shape friend.");
      if (next.length === pairs.length) onComplete();
    } else {
      setMessage("That one is different. Try another shape.");
      setKeyboardChoice(null);
    }
  }

  function beginDrag(event: PointerEvent<HTMLButtonElement>, pair: MatchPair) {
    if (matched.includes(pair.id) || complete) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(pair);
    setKeyboardChoice(null);
    setDragPosition({ x: event.clientX, y: event.clientY });
    setMessage(`Move ${pair.label} to its matching shadow.`);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (dragging) setDragPosition({ x: event.clientX, y: event.clientY });
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-match-target]");
    const targetId = target?.dataset.matchTarget;
    if (targetId) placeOn(targetId);
    else setMessage("Drop the shape on one of the shadows.");
    setDragging(null);
  }

  function handleTargetKey(event: KeyboardEvent<HTMLButtonElement>, targetId: string) {
    if ((event.key === "Enter" || event.key === " ") && keyboardChoice) {
      event.preventDefault();
      placeOn(targetId);
    }
  }

  function reset() {
    setMatched([]);
    setDragging(null);
    setKeyboardChoice(null);
    setMessage("Drag each shape to the same shape on the other side.");
  }

  return <div className="drag-match-game" onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={() => setDragging(null)} aria-labelledby={labelledBy}>
    <p className="drag-match-instruction">{complete ? "You did it! Every shape has a friend." : "Pick up a shape. Drag it onto the matching shadow."}</p>
    <div className="drag-match-columns">
      <section className="drag-match-tray" aria-label="Shapes to match">
        <h2>Shapes</h2>
        <div className="drag-match-items">
          {pairs.map((pair) => <button
            className={`drag-match-piece ${dragging?.id === pair.id ? "being-dragged" : ""} ${matched.includes(pair.id) ? "matched" : ""}`}
            key={pair.id}
            onPointerDown={(event) => beginDrag(event, pair)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setKeyboardChoice(pair.id);
                setMessage(`${pair.label} picked up. Choose its matching shadow.`);
              }
            }}
            aria-label={`Pick up ${pair.label} and drag it to its shadow`}
            aria-pressed={keyboardChoice === pair.id}
            aria-grabbed={dragging?.id === pair.id}
            disabled={matched.includes(pair.id)}
          ><span aria-hidden="true">{pair.shape}</span><small>{pair.label}</small></button>)}
        </div>
      </section>
      <section className="drag-match-targets" aria-label="Matching shape shadows">
        <h2>Find its friend</h2>
        <div className="drag-match-items">
          {pairs.map((pair) => <button
            className={`drag-match-target ${matched.includes(pair.id) ? "matched" : ""} ${dragging ? "drop-ready" : ""}`}
            key={pair.id}
            data-match-target={pair.id}
            onKeyDown={(event) => handleTargetKey(event, pair.id)}
            aria-label={`${matched.includes(pair.id) ? "Matched" : "Drop on"} ${pair.label} shadow`}
            disabled={matched.includes(pair.id)}
          ><span aria-hidden="true">{pair.shape}</span><small>{matched.includes(pair.id) ? `✓ ${pair.label}` : "Drop here"}</small></button>)}
        </div>
      </section>
    </div>
    <p className="drag-match-feedback" role="status">{message}</p>
    {complete && <button className="primary-action drag-match-reset" onClick={reset}>Play again</button>}
    {dragging && <span className="drag-match-ghost" style={{ left: dragPosition.x, top: dragPosition.y }} aria-hidden="true">{dragging.shape}</span>}
  </div>;
}
