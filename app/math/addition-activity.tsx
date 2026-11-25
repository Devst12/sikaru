"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

type Operation = "add" | "subtract" | "multiply" | "divide";
type ExplanationPhase = "first" | "second" | "count" | "answer" | "done" | null;
type MathProblem = { left: number; right: number; answer: number; choices: number[] };

const problems: Record<Operation, MathProblem> = {
  add: { left: 3, right: 4, answer: 7, choices: [6, 7, 8] },
  subtract: { left: 7, right: 4, answer: 3, choices: [2, 3, 4] },
  multiply: { left: 2, right: 3, answer: 6, choices: [5, 6, 7] },
  divide: { left: 6, right: 2, answer: 3, choices: [2, 3, 4] },
};

const groupColors = ["#5e89ff", "#ffad68", "#a77af4", "#54b99a"];

function operationSymbol(operation: Operation): string {
  return { add: "+", subtract: "−", multiply: "×", divide: "÷" }[operation];
}

function randomInteger(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffled<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}

function makeRandomProblem(operation: Operation, previous: MathProblem): MathProblem {
  let left = previous.left;
  let right = previous.right;
  let answer = previous.answer;

  for (let attempt = 0; attempt < 12 && left === previous.left && right === previous.right; attempt += 1) {
    if (operation === "add") {
      left = randomInteger(1, 5);
      right = randomInteger(1, 10 - left);
      answer = left + right;
    } else if (operation === "subtract") {
      left = randomInteger(2, 10);
      right = randomInteger(1, left - 1);
      answer = left - right;
    } else if (operation === "multiply") {
      left = randomInteger(2, 3);
      right = randomInteger(2, 3);
      answer = left * right;
    } else {
      right = randomInteger(2, 4);
      answer = randomInteger(2, Math.max(2, Math.floor(10 / right)));
      left = answer * right;
    }
  }

  const distractors = shuffled([answer - 1, answer + 1, answer - 2, answer + 2]
    .filter((choice) => choice >= 0 && choice <= 10 && choice !== answer))
    .slice(0, 2);

  return { left, right, answer, choices: shuffled([answer, ...distractors]) };
}

export function AdditionActivity() {
  const [operation, setOperation] = useState<Operation>("add");
  const [problem, setProblem] = useState<MathProblem>(problems.add);
  const [revealed, setRevealed] = useState(false);
  const [phase, setPhase] = useState<ExplanationPhase>(null);
  const [message, setMessage] = useState("");
  const timers = useRef<number[]>([]);
  useEffect(() => () => {
    timers.current.forEach(window.clearTimeout);
  }, []);

  function clearTimers() {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }

  function changeOperation(next: Operation) {
    clearTimers();
    setOperation(next);
    setProblem(problems[next]);
    setRevealed(false);
    setPhase(null);
    setMessage("");
  }

  function showIdea(correct = false) {
    if (phase !== null) return;
    clearTimers();
    const countDuration = operation === "add" ? 3200
      : operation === "multiply" ? problem.left * 900
        : 2000;
    setPhase("first");
    const firstMessage = operation === "add"
      ? `First, look at the ${problem.left} blue circles.`
      : operation === "subtract"
        ? `Start with ${problem.left} circles. The orange ones will be taken away.`
        : operation === "multiply"
          ? `Look: every group has ${problem.right} circles.`
          : `Share ${problem.left} circles equally between ${problem.right} plates.`;
    setMessage(firstMessage);

    timers.current = [
      window.setTimeout(() => {
        setPhase("second");
        setMessage(operation === "add"
          ? `Now bring in ${problem.right} more orange circles.`
          : operation === "subtract"
            ? `Take away ${problem.right} orange circles. Let’s see what stays.`
            : operation === "multiply"
              ? `Count by ${problem.right}s as each group joins: ${Array.from({ length: problem.left }, (_, index) => (index + 1) * problem.right).join(", ")}.`
              : `Share one circle to each plate, again and again.`);
      }, 2500),
      window.setTimeout(() => {
        setPhase("count");
        setMessage(operation === "add" ? "Count with the circles."
          : operation === "subtract" ? "Count the circles left with me."
            : operation === "multiply" ? "Watch the total grow with each group."
              : `Count the circles on one plate: 1, 2, 3${problem.answer > 3 ? ", …" : ""}.`);
      }, 5000),
      window.setTimeout(() => {
        setPhase("answer");
        setRevealed(true);
        setMessage(correct
          ? `You got it! ${problem.left} ${operationSymbol(operation)} ${problem.right} = ${problem.answer}.`
          : operation === "divide" ? `Each plate gets ${problem.answer} circles.`
            : `There are ${problem.answer} circles altogether.`);
      }, 5000 + countDuration),
      window.setTimeout(() => setPhase("done"), 6200 + countDuration),
    ];
  }

  function chooseAnswer(answer: number) {
    if (answer === problem.answer) {
      showIdea(true);
    } else {
      setMessage("Good try. Count the circles once more, or tap the idea button for help.");
    }
  }

  function tryAgain() {
    clearTimers();
    setRevealed(false);
    setPhase(null);
    setMessage("");
  }

  function nextQuestion() {
    clearTimers();
    setProblem(makeRandomProblem(operation, problem));
    setRevealed(false);
    setPhase(null);
    setMessage("");
  }

  function skipExplanation() {
    clearTimers();
    setPhase("answer");
    setRevealed(true);
    setMessage(`The answer is ${problem.answer}: ${problem.left} ${operationSymbol(operation)} ${problem.right} = ${problem.answer}.`);
  }

  const resultCircleCount = phase === null || operation === "divide"
    ? 0
    : operation === "multiply"
      ? phase === "second" || phase === "count" || phase === "answer" || phase === "done" ? problem.answer : 0
      : operation === "add"
        ? phase === "first" ? problem.left : problem.answer
        : phase === "count" || phase === "answer" || phase === "done" ? problem.answer : problem.left;

  return (
    <main className="activity-shell visual-math-activity">
      <header className="activity-header">
        <Link className="back-link" href="/math" aria-label="Back to math">←</Link>
        <div><span className="activity-eyebrow">MATH · GROUPS AND SHARING</span><h1>Let’s see the numbers</h1></div>
        <span className="activity-level">🌱 <span>Try it</span></span>
      </header>

      <section className="visual-math-board" aria-label="Math activity with addition, subtraction, multiplication, and sharing">
        <div className="operation-row">
          <div className="operation-switch" aria-label="Choose an operation">
            {([
              ["add", "Add"],
              ["subtract", "Take away"],
              ["multiply", "Groups"],
              ["divide", "Share"],
            ] as const).map(([key, label]) => <button className={operation === key ? "selected" : ""} onClick={() => changeOperation(key)} aria-pressed={operation === key} key={key}>{label}</button>)}
          </div>
          <button className="new-question-button" onClick={nextQuestion}>🎲 New question</button>
        </div>

        <p className="visual-math-prompt">{operation === "add" ? "How many circles altogether?" : operation === "subtract" ? "How many circles are left?" : operation === "multiply" ? `${problem.left} groups. ${problem.right} in each.` : "How many on each plate?"}</p>

        <div className="math-equation" aria-label={`${problem.left} ${operationSymbol(operation)} ${problem.right} equals ${revealed ? problem.answer : "question mark"}`}>
          <span>{problem.left}</span><b>{operationSymbol(operation)}</b><span>{problem.right}</span><b>=</b><strong>{revealed ? problem.answer : "?"}</strong>
        </div>

        {(operation === "add" || operation === "subtract") && <div className={`circle-model ${operation} ${phase ? `phase-${phase}` : ""}`}>
          <div className="circle-group first-group" aria-label={`${problem.left} circles`}>
            {Array.from({ length: problem.left }, (_, index) => {
              const isTaken = operation === "subtract" && index >= problem.answer;
              return <span className={`math-circle ${operation === "subtract" ? (isTaken ? "taken-circle" : "remaining-circle") : "first-color"}`} key={`first-${index}`} />;
            })}
          </div>
          <span className="model-operator" aria-hidden="true">{operationSymbol(operation)}</span>
          <div className="circle-group second-group" aria-label={`${problem.right} circles`}>
            {Array.from({ length: problem.right }, (_, index) => <span className={`math-circle ${operation === "add" ? "second-color" : "taken-circle"}`} key={`second-${index}`} />)}
          </div>
          <span className="model-equals" aria-hidden="true">→</span>
          <div className={`circle-group result-group ${phase ? "visible" : ""}`} aria-label={resultCircleCount ? `${resultCircleCount} circles in the explanation` : "Answer circles appear here"}>
            {Array.from({ length: resultCircleCount }, (_, index) => {
              const isTaken = operation === "subtract" && index >= problem.answer;
              const colorClass = operation === "add"
                ? index < problem.left ? "first-color" : "second-color"
                : isTaken ? "taken-circle" : "remaining-circle";
              const isCounting = phase === "count" || phase === "answer" || phase === "done";
              return <span className={`math-circle ${colorClass} ${operation === "subtract" && phase === "second" && isTaken ? "leaving-circle" : ""} ${phase === "count" ? "counted-circle" : ""}`} style={{ "--circle-index": index } as CSSProperties} key={`result-${index}`}>
                {isCounting && <span className="circle-count-label">{index + 1}</span>}
              </span>;
            })}
            {phase === null && <span className="result-question">?</span>}
          </div>
        </div>}

        {operation === "multiply" && <div className={`circle-model multiplication-model ${phase ? `phase-${phase}` : ""}`}>
          <div className="multiplication-groups" aria-label={`${problem.left} equal groups with ${problem.right} circles in each`}>
            {Array.from({ length: problem.left }, (_, groupIndex) => <div className="multiplication-plate" style={{ "--group-index": groupIndex } as CSSProperties} key={`group-${groupIndex}`}>
              <div className="plate-circles">
                {Array.from({ length: problem.right }, (_, circleIndex) => <span className="math-circle" style={{ "--group-color": groupColors[groupIndex % groupColors.length] } as CSSProperties} key={`group-${groupIndex}-circle-${circleIndex}`} />)}
              </div>
            </div>)}
          </div>
          <span className="model-equals" aria-hidden="true">→</span>
          <div className={`circle-group result-group multiplication-results ${resultCircleCount ? "visible" : ""}`} aria-label={resultCircleCount ? `${resultCircleCount} circles from equal groups` : "Total appears here"}>
            {Array.from({ length: resultCircleCount ? problem.left : 0 }, (_, groupIndex) => {
              const isCounting = phase === "count" || phase === "answer" || phase === "done";
              return <div className={`multiplication-result-group ${phase === "count" ? "counted-group" : ""}`} style={{
                "--group-color": groupColors[groupIndex % groupColors.length],
                "--group-index": groupIndex,
                "--count-delay": `${groupIndex * 900}ms`,
              } as CSSProperties} key={`total-group-${groupIndex}`}>
                {Array.from({ length: problem.right }, (_, withinGroupIndex) => <span className="math-circle grouped-result-circle" style={{
                  "--group-color": groupColors[groupIndex % groupColors.length],
                  "--group-index": groupIndex,
                  "--within-group-index": withinGroupIndex,
                } as CSSProperties} key={`total-${groupIndex}-${withinGroupIndex}`}>
                  {isCounting && withinGroupIndex === problem.right - 1 && <span className="circle-count-label">{(groupIndex + 1) * problem.right}</span>}
                </span>)}
              </div>;
            })}
            {phase === null && <span className="result-question">?</span>}
          </div>
        </div>}

        {operation === "divide" && <div className={`circle-model division-model ${phase ? `phase-${phase}` : ""}`}>
          <div className="circle-group division-source" aria-label={`${problem.left} circles to share`}>
            {Array.from({ length: problem.left }, (_, index) => <span className="math-circle first-color" key={`share-source-${index}`} />)}
          </div>
          <span className="model-equals" aria-hidden="true">→</span>
          <div className="division-plates">
            {Array.from({ length: problem.right }, (_, plateIndex) => <div className="division-plate" key={`plate-${plateIndex}`} aria-label={`Plate ${plateIndex + 1}`}>
              <span className="group-number">Plate {plateIndex + 1}</span>
              <div className="plate-circles">
                {Array.from({ length: phase && phase !== "first" ? problem.answer : 0 }, (_, circleIndex) => {
                  const isCounting = phase === "count" || phase === "answer" || phase === "done";
                  const shareDelay = circleIndex * 420 + plateIndex * 140;
                  return <span className={`math-circle division-circle ${phase === "count" && plateIndex === 0 ? "counted-circle" : ""}`} style={{
                    "--group-color": groupColors[plateIndex % groupColors.length],
                    "--share-delay": `${shareDelay}ms`,
                    "--circle-index": circleIndex,
                    "--count-delay": `${circleIndex * 400}ms`,
                  } as CSSProperties} key={`plate-${plateIndex}-circle-${circleIndex}`}>
                    {isCounting && plateIndex === 0 && <span className="circle-count-label">{circleIndex + 1}</span>}
                  </span>;
                })}
                {(!phase || phase === "first") && <span className="plate-question">?</span>}
              </div>
            </div>)}
          </div>
        </div>}

        <div className="answer-area">
          {!revealed ? (
            <>
              <p className="answer-prompt">{phase ? "Watch the groups" : "Choose the answer"}</p>
              <div className="visual-answer-options">
                {problem.choices.map((answer) => <button className="answer-button" key={answer} onClick={() => chooseAnswer(answer)} disabled={phase !== null}>{answer}</button>)}
              </div>
            </>
          ) : <div className="math-completion-actions">
            <button className="secondary-action math-again-button" onClick={tryAgain}>Try again</button>
            <button className="primary-action next-question-button" onClick={nextQuestion}>Next question <span aria-hidden="true">→</span></button>
          </div>}
        </div>
      </section>

      {message && <p className="math-feedback" role="status">{message}</p>}
      <div className="help-row visual-math-help">
        <button className="help-button idea-button" onClick={() => showIdea()} disabled={phase !== null}><span aria-hidden="true">💡</span> Show me the idea</button>
        {phase !== null && !revealed && <button className="help-button skip-button" onClick={skipExplanation}>Skip explanation <span aria-hidden="true">→</span></button>}
      </div>
    </main>
  );
}
