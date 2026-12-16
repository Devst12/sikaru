"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import bundledCounting from "@/content/math-counting.json";
import { recordActivityResult } from "@/app/engine/progress";

type Stage = "watch" | "build" | "solve" | "done";
type CountingWay = "objects" | "oneToOne" | "tenFrame" | "dots" | "numberLine";
type CountingLesson = typeof bundledCounting[number];

const countingWays: { id: CountingWay; label: string }[] = [
  { id: "objects", label: "Fruit" },
  { id: "oneToOne", label: "Touch & count" },
  { id: "tenFrame", label: "Fill boxes" },
  { id: "dots", label: "Dot picture" },
  { id: "numberLine", label: "Number walk" },
];

const STARTER_LESSON = bundledCounting[0];

function makeNextCountingLesson(previous: CountingLesson): CountingLesson {
  const counts = [1, 2, 3, 4, 5].filter((count) => count !== previous.answer);
  const answer = counts[Math.floor(Math.random() * counts.length)];
  const fruitPool = STARTER_LESSON.objects;
  const objects = Array.from({ length: answer }, (_, index) => ({
    ...fruitPool[index % fruitPool.length],
    id: `fruit-${index + 1}`,
  }));
  return {
    ...STARTER_LESSON,
    id: `count-fruit-${answer}`,
    answer,
    objects,
    question: "Count the fruit. How many are there?",
  };
}

export function CountingActivity() {
  const [lesson, setLesson] = useState<CountingLesson>(STARTER_LESSON);
  const [way, setWay] = useState<CountingWay>("objects");
  const [stage, setStage] = useState<Stage>("watch");
  const [watched, setWatched] = useState(false);
  const [built, setBuilt] = useState<number[]>([]);
  const [hintOpen, setHintOpen] = useState(false);
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [message, setMessage] = useState("");
  const fruitNames = lesson.objects.map((fruit) => fruit.name).join(", ");
  const prompt = stage === "watch" ? `Look at each fruit: ${fruitNames}. Let’s count them together.`
    : stage === "build" ? way === "objects" ? "Tap each named fruit once to put it in the basket."
      : way === "oneToOne" ? "Touch one fruit at a time. Count each fruit only once."
        : way === "tenFrame" ? "Tap the next empty box to count one fruit at a time."
          : way === "dots" ? "Touch every fruit dot once as you count."
            : "Tap 1, then 2. Keep walking until you reach the last fruit."
      : stage === "solve" ? built.length === lesson.answer ? `You counted ${lesson.answer} fruits. Which number tells how many?` : "Which number shows how many fruits there are?"
        : `You counted ${lesson.answer} fruits. Great work!`;

  useEffect(() => {
    let active = true;
    void fetch("/api/content?kind=math-counting")
      .then((response) => {
        if (!response.ok) throw new Error("Content request failed");
        return response.json() as Promise<{ items: CountingLesson[] }>;
      })
      .then((data) => {
        if (active && data.items[0]) setLesson(data.items[0]);
      })
      .catch(() => {
        console.error("[math] Content refresh failed; bundled counting lesson is still available.");
      });
    return () => { active = false; };
  }, []);

  function chooseAnswer(answer: number) {
    if (answer === lesson.answer) {
      recordActivityResult("math-counting", 3);
      setMessage(`Yes! There are ${lesson.answer} fruits: ${fruitNames}.`);
      setStage("done");
    } else {
      setMessage("Good try. Count each fruit once, then choose a number again.");
    }
  }

  function addToBasket(index: number) {
    if (stage !== "build" || built.includes(index) || built.length >= lesson.answer) return;
    setBuilt([...built, index]);
    setMessage("");
  }

  function tapNextHop(number: number) {
    if (stage !== "build" || number !== built.length + 1) return;
    setBuilt([...built, number - 1]);
    setMessage("");
  }

  function chooseWay(nextWay: CountingWay) {
    if (nextWay === way) return;
    setWay(nextWay);
    setStage("watch");
    setWatched(false);
    setBuilt([]);
    setMessage("");
  }

  function chooseStage(nextStage: "watch" | "build" | "solve") {
    if (nextStage === "build" && !watched) return;
    if (nextStage === "watch") {
      setBuilt([]);
      setStage("watch");
    } else if (nextStage === "build") {
      setBuilt([]);
      setStage("build");
    } else {
      setStage("solve");
    }
    setMessage("");
  }

  function nextQuestion() {
    setLesson(makeNextCountingLesson(lesson));
    setWay("objects");
    setBuilt([]);
    setWatched(false);
    setMessage("");
    setHintOpen(false);
    setTeacherOpen(false);
    setStage("watch");
  }

  return (
    <main className="activity-shell">
      <header className="activity-header">
        <Link className="back-link" href="/math" aria-label="Back to math">←</Link>
        <div><span className="activity-eyebrow">MATH · COUNTING</span><h1>{lesson.title}</h1></div>
        <span className="activity-level">🌱 <span>Level 1</span></span>
      </header>

      <nav className="stage-tabs" aria-label="Learning steps">
        {(["watch", "build", "solve"] as const).map((step, index) => (
          <button className={`stage-tab ${stage === step ? "active" : ""} ${stage === "done" ? "complete" : ""}`} key={step} onClick={() => stage !== "done" && chooseStage(step)} disabled={stage === "done" || (step === "build" && !watched)} aria-current={stage === step ? "step" : undefined}>
            <span>{index === 0 ? "👀" : index === 1 ? "🖐️" : "⭐"}</span>
            <span>{step === "watch" ? "Look" : step === "build" ? "Make" : "Answer"}</span>
          </button>
        ))}
      </nav>

      <nav className="counting-way-switch" aria-label="Choose another way to see the number">
        {countingWays.map((item) => <button className={way === item.id ? "selected" : ""} key={item.id} onClick={() => chooseWay(item.id)} aria-pressed={way === item.id}>{item.label}</button>)}
      </nav>

      <section className="activity-board">
        <div className="activity-prompt">
          <span className="prompt-mascot" aria-hidden="true">🐻</span>
          <p>{prompt}</p>
        </div>

        {way === "objects" && <div className={`fruit-scene ${stage === "build" ? "building" : ""}`}>
          {lesson.objects.map((fruit, index) => (
            <button
              className={`fruit-piece ${stage === "build" && built.includes(index) ? "in-basket" : ""}`}
              key={fruit.id}
              onClick={() => addToBasket(index)}
              aria-label={`${fruit.name} ${index + 1}${built.includes(index) ? ", in basket" : ""}`}
              disabled={stage !== "build" || built.includes(index)}
            ><span className="fruit-icon">{fruit.icon}</span><span className="fruit-name">{fruit.name}</span><span className="fruit-count">{stage === "watch" ? index + 1 : ""}</span></button>
          ))}
          {stage === "build" && <div className="basket" aria-label={`${built.length} fruits in basket`}>{built.map((index) => <span key={lesson.objects[index].id}>{lesson.objects[index].icon}</span>)}<small>{built.length} / {lesson.answer}</small></div>}
          {stage === "solve" && <div className="equation-bar"><span>{lesson.objects.map((fruit) => fruit.icon).join(" ")}</span><b>=</b><strong>?</strong></div>}
        </div>}

        {way === "oneToOne" && <div className="one-to-one-scene">
          <div className="one-to-one-pairs">{lesson.objects.map((fruit, index) => <button className={`one-to-one-pair ${built.includes(index) ? "counted" : ""}`} key={fruit.id} onClick={() => addToBasket(index)} disabled={stage !== "build" || built.includes(index)} aria-label={`${fruit.name}, ${built.includes(index) ? "counted" : "not counted yet"}`}><span>{fruit.icon}</span><small>{fruit.name}</small><i>{built.includes(index) ? "✓" : stage === "watch" ? index + 1 : "Touch me"}</i></button>)}</div>
          <div className="one-to-one-basket" aria-label={`${built.length} objects counted`}>🧺 <strong>{built.length} / {lesson.answer}</strong></div>
        </div>}

        {way === "tenFrame" && <div className="counting-ten-frame" aria-label={`Ten frame with ${lesson.answer} spaces`}>
          {Array.from({ length: 10 }, (_, index) => <button className={`counting-frame-cell ${index < lesson.answer ? "target" : ""} ${built.includes(index) ? "filled" : ""}`} key={index} onClick={() => addToBasket(index)} disabled={stage !== "build" || index >= lesson.answer || built.includes(index)} aria-label={`Box ${index + 1}${index < lesson.answer ? ` for ${lesson.objects[index].name}` : ""}${built.includes(index) ? ", filled" : ""}`}>{built.includes(index) ? lesson.objects[index].icon : stage === "watch" && index < lesson.answer ? "●" : ""}</button>)}
          <p>{stage === "build" ? `${built.length} of ${lesson.answer} filled` : `See ${lesson.answer} spaces filled.`}</p>
        </div>}

        {way === "dots" && <div className={`counting-dot-pattern dots-${lesson.answer}`} aria-label={`${lesson.answer} fruit dots`}>
          {Array.from({ length: 9 }, (_, position) => {
            const activePositions: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8] };
            const fruitIndex = activePositions[lesson.answer].indexOf(position);
            return fruitIndex >= 0 ? <button className={built.includes(fruitIndex) ? "counted" : ""} key={position} onClick={() => addToBasket(fruitIndex)} disabled={stage !== "build" || built.includes(fruitIndex)}>{stage === "watch" ? lesson.objects[fruitIndex].icon : built.includes(fruitIndex) ? "✓" : "?"}</button> : <span key={position} />;
          })}
          <p>{stage === "build" ? `Touch each dot once: ${built.length} of ${lesson.answer}.` : `A dot pattern helps your eyes see ${lesson.answer}.`}</p>
        </div>}

        {way === "numberLine" && <div className="counting-number-line">
          {Array.from({ length: lesson.answer + 1 }, (_, number) => <button className={number <= built.length ? "visited" : ""} key={number} onClick={() => tapNextHop(number)} disabled={stage !== "build" || number === 0 || number <= built.length || number !== built.length + 1} aria-label={`Number ${number}`}>{number === built.length && stage === "build" && number > 0 ? lesson.objects[number - 1].icon : number}</button>)}
          <p>{stage === "build" ? `Walk one step at a time: ${built.length} of ${lesson.answer}.` : `Start at zero and walk to ${lesson.answer}.`}</p>
        </div>}

        {stage === "watch" && <div className="watch-count" aria-label={`${lesson.answer} fruits`}>{lesson.objects.map((fruit, index) => <span key={fruit.id}>{index > 0 && <i>·</i>}{index + 1}</span>)}</div>}
        {stage === "watch" && <div className="counting-stage-actions">
          <button className="primary-action counting-build-start" onClick={() => { setWatched(true); setBuilt([]); setMessage(""); setStage("build"); }}>I see it · Build <span aria-hidden="true">→</span></button>
          <button className="secondary-action counting-answer-now" onClick={() => chooseStage("solve")}>I know it · Answer</button>
        </div>}
        {stage === "build" && <div className="build-footer"><span>In your basket</span><strong>{built.length} <small>of {lesson.answer}</small></strong><button className="primary-action" onClick={() => { if (built.length === lesson.answer) { setMessage(""); setStage("solve"); } else { setMessage(`Keep going. Put all ${lesson.answer} fruits in the basket first.`); } }}>Check my basket <span aria-hidden="true">→</span></button></div>}
        {stage === "solve" && <div className="answer-options" aria-label="Choose the number of fruits">{[lesson.answer - 1, lesson.answer, lesson.answer + 1].map((answer) => <button className="answer-button" key={answer} onClick={() => chooseAnswer(answer)} aria-label={`Choose ${answer} fruits`}>{answer}</button>)}</div>}
        {(stage === "done" || message) && <div className="kind-feedback" role="status"><span aria-hidden="true">✨</span> {message}</div>}
        {stage === "done" && <button className="primary-action replay-action" onClick={nextQuestion}>Next question</button>}
      </section>

      <div className="help-row">
        <button className={`help-button ${hintOpen ? "selected" : ""}`} onClick={() => setHintOpen(!hintOpen)}><span>💡</span> Need a hint?</button>
        <button className="help-button" onClick={() => setTeacherOpen(!teacherOpen)}><span>✋</span> Ask your teacher</button>
      </div>
      {(hintOpen || teacherOpen) && <aside className="teacher-note"><strong>{teacherOpen ? "Teacher card · Count together" : "A little look"}</strong><p>{teacherOpen ? "Say: Let’s touch each fruit as we count. Ask: What number comes after three? Mix-up: Count each fruit just once." : "Point to each fruit as you count: one, two, three, four."}</p></aside>}
    </main>
  );
}
