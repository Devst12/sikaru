"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import bundledCounting from "@/content/math-counting.json";
import { recordActivityResult } from "@/app/engine/progress";
import { showWrongAnswerFeedback } from "@/app/engine/wrong-answer-feedback";
import { ActivityResult } from "@/app/activity-result";

type Stage = "watch" | "solve" | "done";
type CountingWay = "objects" | "oneToOne" | "tenFrame" | "dots" | "numberLine";
type CountingLesson = typeof bundledCounting[number];

const countingWays: { id: CountingWay; label: string }[] = [
  { id: "objects", label: "Fruit" },
  { id: "oneToOne", label: "Touch & count" },
  { id: "tenFrame", label: "Ten frame" },
  { id: "dots", label: "Dot picture" },
  { id: "numberLine", label: "Number line" },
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
  const [hintOpen, setHintOpen] = useState(false);
  const [customCount, setCustomCount] = useState(String(STARTER_LESSON.answer));
  const [customCountError, setCustomCountError] = useState("");
  const [message, setMessage] = useState("");
  const fruitNames = lesson.objects.map((fruit) => fruit.name).join(", ");

  function setCount(answer: number) {
    const fruitPool = STARTER_LESSON.objects;
    const objects = Array.from({ length: answer }, (_, index) => ({ ...fruitPool[index % fruitPool.length], id: `fruit-${index + 1}` }));
    setLesson({ ...STARTER_LESSON, id: `count-fruit-${answer}`, answer, objects });
    setStage("watch");
    setMessage("");
  }

  function useCustomCount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = Number(customCount);
    if (!Number.isInteger(answer) || answer < 1 || answer > 20) {
      setCustomCountError("Choose a whole number from 1 to 20.");
      return;
    }
    setCount(answer);
    setCustomCountError("");
  }

  function chooseAnswer(answer: number) {
    if (answer === lesson.answer) {
      recordActivityResult("math-counting", 3);
      setMessage(`Yes! There are ${lesson.answer} fruits: ${fruitNames}.`);
      setStage("done");
    } else {
      showWrongAnswerFeedback();
      setMessage("Good try. Count each fruit once, then choose a number again.");
    }
  }

  function nextQuestion() {
    const nextLesson = makeNextCountingLesson(lesson);
    setCount(nextLesson.answer);
    setCustomCount(String(nextLesson.answer));
    setWay("objects");
    setHintOpen(false);
  }

  return (
    <main className="activity-shell math-activity">
      <header className="activity-header">
        <Link className="back-link" href="/math" aria-label="Back to math">←</Link>
        <div><span className="activity-eyebrow">MATH · COUNTING</span><h1>{lesson.title}</h1></div>
        <span className="activity-level"><span>Count to {lesson.answer}</span></span>
      </header>

      <details className="teacher-question">
        <summary>Choose your own number</summary>
        <form onSubmit={useCustomCount}>
          <div className="teacher-question-numbers">
            <label>Count up to
              <input type="number" min="1" max="20" value={customCount} onChange={(event) => setCustomCount(event.target.value)} />
            </label>
            <button className="primary-action" type="submit">Use number</button>
          </div>
          {customCountError && <p className="teacher-question-error" role="alert">{customCountError}</p>}
        </form>
      </details>

      <nav className="stage-tabs" aria-label="Learning steps">
        {(["watch", "solve"] as const).map((step) => <button className={`stage-tab ${stage === step ? "active" : ""} ${stage === "done" ? "complete" : ""}`} key={step} onClick={() => stage !== "done" && setStage(step)} disabled={stage === "done"} aria-current={stage === step ? "step" : undefined}><span>{step === "watch" ? "👀" : "⭐"}</span><span>{step === "watch" ? "Look" : "Answer"}</span></button>)}
      </nav>
      <nav className="counting-way-switch" aria-label="Choose another way to see the number">
        {countingWays.map((item) => <button className={way === item.id ? "selected" : ""} key={item.id} onClick={() => { setWay(item.id); setStage("watch"); setMessage(""); }} aria-pressed={way === item.id}>{item.label}</button>)}
      </nav>

      <section className="activity-board">
        <div className="activity-prompt"><span className="prompt-mascot" aria-hidden="true">🐻</span><p>{stage === "watch" ? `Look at each fruit: ${fruitNames}. Let’s count them together.` : stage === "solve" ? `Which number shows how many fruits there are?` : `You counted ${lesson.answer} fruits. Great work!`}</p></div>

        {way === "objects" && <div className="fruit-scene">{lesson.objects.map((fruit, index) => <div className="fruit-piece" key={fruit.id}><span className="fruit-icon">{fruit.icon}</span><span className="fruit-name">{fruit.name}</span><span className="fruit-count">{index + 1}</span></div>)}</div>}
        {way === "oneToOne" && <div className="one-to-one-scene"><div className="one-to-one-pairs">{lesson.objects.map((fruit, index) => <div className="one-to-one-pair" key={fruit.id}><span>{fruit.icon}</span><small>{fruit.name}</small><i>{index + 1}</i></div>)}</div></div>}
        {way === "tenFrame" && <div className="counting-ten-frame" aria-label={`${lesson.answer} counters in a frame`}>{lesson.objects.map((fruit) => <span className="counting-frame-cell filled" key={fruit.id}>{fruit.icon}</span>)}<p>{lesson.answer} counters</p></div>}
        {way === "dots" && <div className="counting-dot-pattern" aria-label={`${lesson.answer} fruit dots`}>{lesson.objects.map((fruit, index) => <span className="counting-dot" key={fruit.id}>{fruit.icon}<small>{index + 1}</small></span>)}<p>Count each dot once: {lesson.answer} in all.</p></div>}
        {way === "numberLine" && <div className="counting-number-line">{Array.from({ length: lesson.answer + 1 }, (_, number) => <span className={number > 0 ? "visited" : ""} key={number}>{number}</span>)}<p>Start at zero and count to {lesson.answer}.</p></div>}

        {stage === "watch" && <div className="counting-stage-actions"><button className="primary-action counting-answer-start" onClick={() => setStage("solve")}>I know it · Answer <span aria-hidden="true">→</span></button></div>}
        {stage === "solve" && <><div className="equation-bar"><span>{lesson.objects.slice(0, 10).map((fruit) => fruit.icon).join(" ")}{lesson.answer > 10 ? " …" : ""}</span><b>=</b><strong>?</strong></div><div className="answer-options" aria-label="Choose the number of fruits">{[Math.max(1, lesson.answer - 1), lesson.answer, Math.min(20, lesson.answer + 1)].filter((answer, index, answers) => answers.indexOf(answer) === index).map((answer) => <button className="answer-button" key={answer} onClick={() => chooseAnswer(answer)} aria-label={`Choose ${answer} fruits`}>{answer}</button>)}</div></>}
        {(stage === "done" || message) && <div className="kind-feedback" role="status"><span aria-hidden="true">✨</span> {message}</div>}
      </section>

      {stage === "done" && <ActivityResult title="Amazing counting!" message={`Three stars! You counted ${lesson.answer} fruits.`} messageNepali={`तीन तारा! तपाईंले ${lesson.answer} वटा फल गन्नुभयो।`} onRetry={() => { setMessage(""); setStage("solve"); }} onNext={nextQuestion} />}

      <div className="help-row"><button className={`help-button ${hintOpen ? "selected" : ""}`} onClick={() => setHintOpen(!hintOpen)}><span>💡</span> Need a hint?</button></div>
      {hintOpen && <aside className="teacher-note"><strong>A little look</strong><p>Point to each fruit and say its number. The last number tells how many there are.</p></aside>}
    </main>
  );
}
