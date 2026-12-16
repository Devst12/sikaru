"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import bundledShapes from "@/content/shape-pairs.json";
import { recordActivityResult } from "@/app/engine/progress";
import { DragMatchBoard, type MatchPair } from "./drag-match-board";

export function MatchingActivity() {
  const [pairs, setPairs] = useState<MatchPair[]>(bundledShapes[0].pairs);
  const [title, setTitle] = useState("Drag each shape to its friend");
  const [contentNotice, setContentNotice] = useState("");

  useEffect(() => {
    let active = true;
    void fetch("/api/content?kind=shape-pairs")
      .then((response) => {
        if (!response.ok) throw new Error("Content request failed");
        return response.json() as Promise<{ items: typeof bundledShapes }>;
      })
      .then((data) => {
        const puzzle = data.items[0];
        if (!active || !puzzle) return;
        setPairs(puzzle.pairs);
        setTitle(puzzle.title);
      })
      .catch(() => {
        if (active) setContentNotice("Starter shapes are ready. You can play without internet.");
      });
    return () => { active = false; };
  }, []);

  function completeRound() {
    recordActivityResult("puzzle-matching", 3);
  }

  return <main className="activity-shell puzzle-activity drag-matching-activity">
    <header className="activity-header">
      <Link className="back-link" href="/puzzles" aria-label="Back to puzzles">←</Link>
      <div><span className="activity-eyebrow">PUZZLES · MATCH</span><h1 id="drag-match-title">{title}</h1></div>
      <span className="activity-level">🧩 <span>Drag and match</span></span>
    </header>
    {contentNotice && <p className="content-notice" role="status">{contentNotice}</p>}
    <DragMatchBoard pairs={pairs} onComplete={completeRound} labelledBy="drag-match-title" />
    <div className="help-row drag-match-help">
      <details className="child-help-card"><summary>Need a little help?</summary><p>Look at the shape. Find the shadow with the same outline. Hold the shape, move it, then let go.</p></details>
      <details className="child-help-card"><summary>For the grown-up</summary><p>Ask the child to name one thing about the shape. Let them try each shadow without rushing.</p></details>
    </div>
  <nav className="activity-home-nav"><Link className="home-return" href="/">Go to the home page</Link></nav>
</main>;
}
