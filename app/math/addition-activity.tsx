"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { recordActivityResult } from "@/app/engine/progress";

type Operation = "add" | "subtract" | "multiply" | "divide";
type MathStage = "watch" | "build" | "solve" | "done";
type VisualWay = "objects" | "numberLine" | "tenFrame" | "partWhole" | "array" | "story";
type ExplanationPhase = "first" | "second" | "count" | "answer" | "done" | null;
type MathProblem = { left: number; right: number; answer: number; choices: number[] };

const problems: Record<Operation, MathProblem> = {
  add: { left: 3, right: 4, answer: 7, choices: [6, 7, 8] },
  subtract: { left: 7, right: 4, answer: 3, choices: [2, 3, 4] },
  multiply: { left: 2, right: 3, answer: 6, choices: [5, 6, 7] },
  divide: { left: 6, right: 2, answer: 3, choices: [2, 3, 4] },
};

const groupColors = ["#5e89ff", "#ffad68", "#a77af4", "#54b99a"];
const waysByOperation: Record<Operation, { id: VisualWay; label: string }[]> = {
  add: [{ id: "objects", label: "Objects" }, { id: "numberLine", label: "Number line" }, { id: "tenFrame", label: "Ten frame" }, { id: "partWhole", label: "Parts" }, { id: "story", label: "Story" }],
  subtract: [{ id: "objects", label: "Objects" }, { id: "numberLine", label: "Hop back" }, { id: "tenFrame", label: "Ten frame" }, { id: "partWhole", label: "Parts" }, { id: "story", label: "Story" }],
  multiply: [{ id: "objects", label: "Groups" }, { id: "numberLine", label: "Jumps" }, { id: "array", label: "Array" }, { id: "tenFrame", label: "Total" }, { id: "story", label: "Story" }],
  divide: [{ id: "objects", label: "Share" }, { id: "numberLine", label: "Group jumps" }, { id: "tenFrame", label: "Groups" }, { id: "partWhole", label: "Whole" }, { id: "story", label: "Story" }],
};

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
  const pairs: [number, number][] = [];
  if (operation === "add") {
    for (let left = 1; left <= 9; left += 1) for (let right = 1; left + right <= 10; right += 1) pairs.push([left, right]);
  } else if (operation === "subtract") {
    for (let left = 2; left <= 10; left += 1) for (let right = 1; right < left; right += 1) pairs.push([left, right]);
  } else if (operation === "multiply") {
    for (let left = 2; left <= 3; left += 1) for (let right = 2; left * right <= 10; right += 1) pairs.push([left, right]);
  } else {
    for (let right = 2; right <= 4; right += 1) for (let answer = 1; answer * right <= 10; answer += 1) pairs.push([answer * right, right]);
  }
  const alternatives = pairs.filter(([left, right]) => left !== previous.left || right !== previous.right);
  const [left, right] = alternatives[randomInteger(0, alternatives.length - 1)] ?? pairs[0];
  const answer = operation === "add" ? left + right
    : operation === "subtract" ? left - right
      : operation === "multiply" ? left * right
        : left / right;
  const distractors = shuffled([answer - 1, answer + 1, answer - 2, answer + 2]
    .filter((choice) => choice >= 0 && choice <= 10 && choice !== answer))
    .slice(0, 2);

  return { left, right, answer, choices: shuffled([answer, ...distractors]) };
}

export function AdditionActivity() {
  const [operation, setOperation] = useState<Operation>("add");
  const [way, setWay] = useState<VisualWay>("objects");
  const [stage, setStage] = useState<MathStage>("watch");
  const [watched, setWatched] = useState(false);
  const [buildCount, setBuildCount] = useState(0);
  const [buildComplete, setBuildComplete] = useState(false);
  const [problem, setProblem] = useState<MathProblem>(problems.add);
  const [teacherQuestion, setTeacherQuestion] = useState("");
  const [teacherQuestionText, setTeacherQuestionText] = useState("");
  const [teacherLeft, setTeacherLeft] = useState("3");
  const [teacherRight, setTeacherRight] = useState("4");
  const [teacherError, setTeacherError] = useState("");
  const teacherQuestionDetails = useRef<HTMLDetailsElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [phase, setPhase] = useState<ExplanationPhase>(null);
  const [message, setMessage] = useState("");
  const buildTarget = operation === "add" || operation === "subtract" ? problem.right
    : operation === "multiply" && way === "tenFrame" ? problem.answer
      : operation === "divide" && way === "numberLine" ? problem.answer
        : problem.left;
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
    setWay("objects");
    setProblem(problems[next]);
    setTeacherLeft(String(problems[next].left));
    setTeacherRight(String(problems[next].right));
    setTeacherError("");
    setStage("watch");
    setWatched(false);
    setBuildCount(0);
    setBuildComplete(false);
    setRevealed(false);
    setPhase(null);
    setMessage("");
    setTeacherQuestion("");
  }

  function showIdea() {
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
        setMessage(operation === "divide" ? `Each plate gets ${problem.answer} circles.`
            : `There are ${problem.answer} circles altogether.`);
      }, 5000 + countDuration),
      window.setTimeout(() => { setPhase("done"); setWatched(true); }, 6200 + countDuration),
    ];
  }

  function chooseAnswer(answer: number) {
    if (answer === problem.answer) {
      recordActivityResult(`math-${operation}`, 3);
      setStage("done");
      setRevealed(true);
      setPhase("done");
      setMessage(`You got it! ${problem.left} ${operationSymbol(operation)} ${problem.right} = ${problem.answer}.`);
    } else {
      setMessage("Good try. Count the circles once more, or tap the idea button for help.");
    }
  }

  function tryAgain() {
    clearTimers();
    setRevealed(false);
    setPhase(null);
    setStage("watch");
    setWatched(false);
    setBuildCount(0);
    setBuildComplete(false);
    setMessage("");
  }

  function nextQuestion() {
    clearTimers();
    setProblem(makeRandomProblem(operation, problem));
    setRevealed(false);
    setPhase(null);
    setStage("watch");
    setWatched(false);
    setBuildCount(0);
    setBuildComplete(false);
    setMessage("");
    setTeacherQuestion("");
  }

  function useTeacherQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const left = Number(teacherLeft);
    const right = Number(teacherRight);
    const answer = operation === "add" ? left + right
      : operation === "subtract" ? left - right
        : operation === "multiply" ? left * right
          : left / right;
    if (!Number.isInteger(left) || !Number.isInteger(right) || left < 1 || right < 1 || left > 10 || right > 10 || answer < 0 || answer > 10 || !Number.isInteger(answer)) {
      setTeacherError("Use numbers from 1 to 10. The answer must be a whole number from 0 to 10.");
      return;
    }
    clearTimers();
    if (teacherQuestionDetails.current) teacherQuestionDetails.current.open = false;
    const distractors = [answer - 1, answer + 1, answer - 2, answer + 2]
      .filter((choice, index, choices) => choice >= 0 && choice <= 10 && choice !== answer && choices.indexOf(choice) === index)
      .slice(0, 2);
    setProblem({ left, right, answer, choices: shuffled([answer, ...distractors]) });
    setTeacherQuestion(teacherQuestionText.trim() || `What is ${left} ${operationSymbol(operation)} ${right}?`);
    setTeacherError("");
    setRevealed(false);
    setPhase(null);
    setStage("watch");
    setWatched(false);
    setBuildCount(0);
    setBuildComplete(false);
    setMessage("");
  }

  function skipExplanation() {
    clearTimers();
    setPhase("done");
    setRevealed(true);
    setWatched(true);
    setMessage(`The answer is ${problem.answer}: ${problem.left} ${operationSymbol(operation)} ${problem.right} = ${problem.answer}.`);
  }

  function chooseWay(next: VisualWay) {
    if (next === way) return;
    clearTimers();
    setWay(next);
    setStage("watch");
    setWatched(false);
    setBuildCount(0);
    setBuildComplete(false);
    setRevealed(false);
    setPhase(null);
    setMessage("");
  }

  function buildOneCounter() {
    if (stage !== "build" || buildComplete || buildCount >= buildTarget) return;
    const next = buildCount + 1;
    setBuildCount(next);
    if (next === buildTarget) {
      setBuildComplete(true);
      setMessage("You built the whole group. Now try the answer.");
    } else {
      setMessage("");
    }
  }

  function beginBuild() {
    setStage("build");
    setBuildCount(0);
    setBuildComplete(false);
    setRevealed(false);
    setPhase(null);
    setMessage("Tap one counter for each thing you can see.");
  }

  function beginSolve() {
    clearTimers();
    setStage("solve");
    setPhase(null);
    setRevealed(false);
    setMessage("Choose the number that answers the question.");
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
          <button className="new-question-button" onClick={nextQuestion}>New question</button>
        </div>

        <details className="teacher-question" ref={teacherQuestionDetails}>
          <summary>Teacher question</summary>
          <form onSubmit={useTeacherQuestion}>
            <label className="teacher-question-prompt">Question
              <input value={teacherQuestionText} onChange={(event) => setTeacherQuestionText(event.target.value)} placeholder="Type a question for your learner" />
            </label>
            <div className="teacher-question-numbers">
              <label>First number
                <input type="number" min="1" max="10" value={teacherLeft} onChange={(event) => setTeacherLeft(event.target.value)} />
              </label>
              <label>Second number
                <input type="number" min="1" max="10" value={teacherRight} onChange={(event) => setTeacherRight(event.target.value)} />
              </label>
              <button className="primary-action" type="submit">Use question</button>
            </div>
            {teacherError && <p className="teacher-question-error" role="alert">{teacherError}</p>}
          </form>
        </details>
        <p className="visual-math-prompt">{teacherQuestion || (operation === "add" ? "How many circles altogether?" : operation === "subtract" ? "How many circles are left?" : operation === "multiply" ? `${problem.left} groups. ${problem.right} in each.` : "How many on each plate?")}</p>

        <div className="math-equation" aria-label={`${problem.left} ${operationSymbol(operation)} ${problem.right} equals ${revealed ? problem.answer : "question mark"}`}>
          <span>{problem.left}</span><b>{operationSymbol(operation)}</b><span>{problem.right}</span><b>=</b><strong>{revealed ? problem.answer : "?"}</strong>
        </div>

        <nav className="visual-way-switch" aria-label="Choose another way to see the idea">
          {waysByOperation[operation].map((item) => <button className={way === item.id ? "selected" : ""} key={item.id} onClick={() => chooseWay(item.id)} aria-pressed={way === item.id}>{item.label}</button>)}
        </nav>

        <nav className="stage-tabs math-stage-tabs" aria-label="Learning steps">
          {(["watch", "build", "solve"] as const).map((step, index) => {
            const enabled = stage !== "done" && (step === "watch" || (step === "build" && watched) || step === "solve");
            return <button className={`stage-tab ${stage === step ? "active" : ""} ${stage === "done" ? "complete" : ""}`} key={step} onClick={() => {
              if (!enabled) return;
              if (step === "watch") setStage("watch");
              if (step === "build" && stage !== "build") beginBuild();
              if (step === "solve") beginSolve();
            }} disabled={!enabled} aria-current={stage === step ? "step" : undefined}>
              <span>{index === 0 ? "👀" : index === 1 ? "🖐️" : "⭐"}</span><span>{step === "solve" ? "Answer" : step[0].toUpperCase() + step.slice(1)}</span>
            </button>;
          })}
        </nav>

        {way === "numberLine" && <NumberLineModel operation={operation} problem={problem} />}
        {way === "tenFrame" && <TenFrameModel operation={operation} problem={problem} />}
        {way === "partWhole" && <PartWholeModel operation={operation} problem={problem} revealed={revealed} />}
        {way === "array" && <ArrayModel problem={problem} />}
        {way === "story" && <StoryModel operation={operation} problem={problem} />}

        {way === "objects" && (operation === "add" || operation === "subtract") && <div className={`circle-model ${operation} ${phase ? `phase-${phase}` : ""}`}>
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

        {way === "objects" && operation === "multiply" && <div className={`circle-model multiplication-model ${phase ? `phase-${phase}` : ""}`}>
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

        {way === "objects" && operation === "divide" && <div className={`circle-model division-model ${phase ? `phase-${phase}` : ""}`}>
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
          {stage === "watch" && !watched && <div className="math-stage-content">
            <p className="answer-prompt">Watch how the numbers work together.</p>
            <div className="math-start-actions">
              <button className="primary-action math-stage-action" onClick={showIdea} disabled={phase !== null}>{phase ? "Watch together…" : "Show me the idea"} <span aria-hidden="true">👀</span></button>
              <button className="secondary-action math-answer-now" onClick={beginSolve}>I know it · Answer</button>
            </div>
          </div>}
          {stage === "watch" && watched && <div className="math-stage-content">
            <p className="answer-prompt">Now make the idea with your hands.</p>
            <button className="primary-action math-stage-action" onClick={beginBuild}>Build it <span aria-hidden="true">→</span></button>
          </div>}
          {stage === "build" && <div className="math-stage-content">
            <p className="answer-prompt">{operation === "multiply" ? way === "story" ? "Add one basket with equal fruit groups." : way === "tenFrame" ? "Fill one space for every fruit." : "Build each equal group." : operation === "divide" ? way === "numberLine" ? "Make equal jumps to count the groups." : "Share each fruit into the plates." : way === "numberLine" ? "Tap each next number to walk the line." : way === "array" ? "Fill each space in the array." : way === "partWhole" ? "Fill or remove the parts to show the answer." : way === "story" ? "Add or take away each story object." : way === "tenFrame" ? "Fill or remove the frame counters." : "Tap each object to build the answer."}</p>
            <MathBuildModel way={way} operation={operation} problem={problem} buildCount={buildCount} buildTarget={buildTarget} onBuild={buildOneCounter} />
            <p className="build-counter-count">{buildCount} of {buildTarget}</p>
            {buildComplete && <button className="primary-action math-stage-action" onClick={beginSolve}>I built it · Solve <span aria-hidden="true">→</span></button>}
          </div>}
          {stage === "solve" && <div className="math-stage-content">
            <p className="answer-prompt">Tap the number that answers the question.</p>
            <div className="visual-answer-options">
              {problem.choices.map((answer) => <button className="answer-button" key={answer} onClick={() => chooseAnswer(answer)} aria-label={`Choose ${answer}`}>{answer}</button>)}
            </div>
          </div>}
          {stage === "done" && <div className="math-completion-actions">
            <button className="secondary-action math-again-button" onClick={tryAgain}>Try again</button>
            <button className="primary-action next-question-button" onClick={nextQuestion}>Next question</button>
          </div>}
        </div>
      </section>

      {message && <p className="math-feedback" role="status">{message}</p>}
      <div className="help-row visual-math-help">
        {stage !== "watch" && <button className="help-button idea-button" onClick={() => { clearTimers(); setStage("watch"); setWatched(false); setBuildComplete(false); setBuildCount(0); setRevealed(false); setPhase(null); setMessage("Let’s look at the model together."); }}><span aria-hidden="true">💡</span> Need a hint?</button>}
        {stage === "watch" && phase !== null && !watched && <button className="help-button skip-button" onClick={skipExplanation}>Skip to building <span aria-hidden="true">→</span></button>}
      </div>
    </main>
  );
}

function MathBuildModel({ way, operation, problem, buildCount, buildTarget, onBuild }: {
  way: VisualWay;
  operation: Operation;
  problem: MathProblem;
  buildCount: number;
  buildTarget: number;
  onBuild: () => void;
}) {
  const values = Array.from({ length: buildTarget }, (_, index) => index + 1);
  const nextNumber = operation === "add" ? problem.left + buildCount + 1
    : operation === "subtract" ? problem.left - buildCount - 1
      : operation === "multiply" ? (buildCount + 1) * problem.right
        : buildCount + 1;

  if (way === "numberLine") {
    const start = operation === "add" || operation === "subtract" ? problem.left : 0;
    return <div className="math-build-model numberline-build-model" aria-label={`Build a number line to ${nextNumber}`}>
      <span className="numberline-build-start">{start}</span>
      {values.map((value) => <button className={value <= buildCount ? "filled" : ""} key={value} onClick={onBuild} disabled={value !== buildCount + 1} aria-label={`Hop to ${operation === "add" || operation === "subtract" ? (operation === "add" ? problem.left + value : problem.left - value) : operation === "multiply" || operation === "divide" ? value * problem.right : value}`} aria-pressed={value <= buildCount}>{operation === "add" || operation === "subtract" ? (operation === "add" ? problem.left + value : problem.left - value) : operation === "multiply" || operation === "divide" ? value * problem.right : value}</button>)}
    </div>;
  }

  if (operation === "multiply" && way !== "tenFrame" && way !== "array") {
    return <div className="math-build-model multiplication-build-model" aria-label={`Build ${problem.left} groups with ${problem.right} in each`}>
      {values.map((group) => <button className={group <= buildCount ? "filled" : ""} key={group} onClick={onBuild} disabled={group !== buildCount + 1} aria-label={`Build group ${group} with ${problem.right} counters`} aria-pressed={group <= buildCount}>
        {way === "story"
          ? <span className="multiplication-build-story">{Array.from({ length: problem.right }, (_, index) => <i key={index}>🍎</i>)}</span>
          : <span className="multiplication-build-dots">{Array.from({ length: problem.right }, (_, index) => <i key={index} />)}</span>}
      </button>)}
    </div>;
  }

  if (operation === "divide" && way !== "tenFrame") {
    return <div className="math-build-model division-build-model" aria-label={`Share ${problem.left} counters into ${problem.right} groups`}>
      <div className={`division-build-source ${way === "partWhole" ? "division-part-source" : ""}`}><span>{way === "story" ? "Apples to share" : way === "partWhole" ? "Whole amount" : "To share"}</span>{Array.from({ length: problem.left }, (_, index) => <button className={index < buildCount ? "filled" : ""} key={index} onClick={onBuild} disabled={index !== buildCount} aria-label={`Share counter ${index + 1}`} aria-pressed={index < buildCount}>{index < buildCount ? way === "story" ? "🍎" : "●" : "○"}</button>)}</div>
      <div className={`division-build-plates ${way === "story" ? "division-story-plates" : way === "partWhole" ? "division-part-plates" : ""}`}>{Array.from({ length: problem.right }, (_, plate) => <div key={plate} aria-label={`Group ${plate + 1}`}><strong>{way === "story" ? `Basket ${plate + 1}` : way === "partWhole" ? `Part ${plate + 1}` : `Plate ${plate + 1}`}</strong>{Array.from({ length: problem.answer }, (_, item) => <i className={plate * problem.answer + item < buildCount ? "filled" : ""} key={item}>{way === "story" && plate * problem.answer + item < buildCount ? "🍎" : ""}</i>)}</div>)}</div>
    </div>;
  }

  if (way === "tenFrame") {
    return <div className={`math-build-model tenframe-build-model ${operation === "subtract" ? "removing" : ""}`} aria-label={`${operation === "subtract" ? "Take away" : "Build"} counters in a ten frame`}>
      {Array.from({ length: 10 }, (_, index) => {
        const isInitial = index < problem.left;
        const isBuilt = operation === "add" ? isInitial || (index >= problem.left && index < problem.left + buildCount)
          : operation === "subtract" ? isInitial && index < problem.left - buildCount
            : index < buildCount;
        const isNext = operation === "subtract" ? index === problem.left - buildCount - 1
          : operation === "add" ? index === problem.left + buildCount
            : index === buildCount;
        return <button className={`${isBuilt ? "filled" : ""} ${operation === "subtract" && isInitial && !isBuilt ? "removed" : ""}`} key={index} onClick={onBuild} disabled={!isNext || buildCount >= buildTarget} aria-label={`Ten frame space ${index + 1}${isBuilt ? ", filled" : ""}`} aria-pressed={isBuilt}>{isBuilt ? "●" : operation === "subtract" && isInitial ? "×" : ""}</button>;
      })}
    </div>;
  }

  if (way === "array") {
    return <div className="math-build-model array-build-model" style={{ "--build-columns": Math.min(problem.left, 5) } as CSSProperties} aria-label={`Build ${problem.left} groups in an array`}>
      {Array.from({ length: problem.left }, (_, row) => <button className={row < buildCount ? "filled" : ""} key={row} onClick={onBuild} disabled={row !== buildCount} aria-label={`Build row ${row + 1} with ${problem.right} counters`} aria-pressed={row < buildCount}><span>{Array.from({ length: problem.right }, (_, column) => <i key={column} />)}</span></button>)}
    </div>;
  }

  if (way === "partWhole") {
    return <div className="math-build-model part-build-model" aria-label={`${operation === "subtract" ? "Take away from" : "Add to"} ${problem.left}`}>
      <div className="part-build-labels"><span>{operation === "subtract" ? `Whole ${problem.left}` : `Part 1 · ${problem.left}`}</span><span>{operation === "subtract" ? `Take away ${buildCount} of ${problem.right}` : `Part 2 · ${buildCount} of ${problem.right}`}</span></div>
      <div className="part-build-track">{Array.from({ length: problem.left }, (_, index) => <span className={index >= problem.left - buildCount && operation === "subtract" ? "removed" : "filled blue"} key={index}>{index >= problem.left - buildCount && operation === "subtract" ? "×" : "●"}</span>)}
        {operation === "add" && Array.from({ length: problem.right }, (_, index) => <button className={index < buildCount ? "filled orange" : ""} key={`add-${index}`} onClick={onBuild} disabled={index !== buildCount} aria-label={`Add part ${index + 1}`} aria-pressed={index < buildCount}>{index < buildCount ? "●" : "＋"}</button>)}
        {operation === "subtract" && <button className="part-remove-action" onClick={onBuild} disabled={buildCount >= buildTarget} aria-label="Take away the next counter">Take one away</button>}
      </div>
    </div>;
  }

  const initialCount = operation === "add" ? problem.left : problem.left;
  const storyToken = operation === "subtract" ? "🐦" : "🍊";
  return <div className={`math-build-model object-build-model ${way === "story" ? "story-build-model" : ""}`} aria-label={`Build ${problem.left} ${operationSymbol(operation)} ${problem.right}`}>
    {Array.from({ length: initialCount }, (_, index) => <span className={operation === "subtract" && index >= problem.left - buildCount ? "removed" : "prefilled"} key={`initial-${index}`}>{operation === "subtract" && index >= problem.left - buildCount ? "×" : way === "story" ? storyToken : "●"}</span>)}
    {operation === "add" && values.map((value) => <button className={value <= buildCount ? "filled" : ""} key={value} onClick={onBuild} disabled={value !== buildCount + 1} aria-label={`Add object ${value}`} aria-pressed={value <= buildCount}>{value <= buildCount ? way === "story" ? "🍊" : "●" : "＋"}</button>)}
    {operation === "subtract" && <button className="part-remove-action" onClick={onBuild} disabled={buildCount >= buildTarget} aria-label="Take away the next object">Take one away</button>}
  </div>;
}

function NumberLineModel({ operation, problem }: { operation: Operation; problem: MathProblem }) {
  const tickX = (number: number) => 34 + number * 59;
  const jumps = operation === "multiply" ? problem.left
    : operation === "divide" ? problem.answer
      : 1;
  const jumpSize = operation === "multiply" ? problem.right
    : operation === "divide" ? problem.right
      : operation === "subtract" ? -problem.right
        : problem.right;
  const start = operation === "subtract" || operation === "add" ? problem.left : 0;
  return <div className="numberline-board" role="img" aria-label={`${problem.left} ${operationSymbol(operation)} ${problem.right} shown on a number line`}>
    <svg viewBox="0 0 660 150" aria-hidden="true">
      <defs><marker id="numberline-arrow" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto"><path d="M0 0 L0 6 L6 3 z" fill="#4f7cff" /></marker></defs>
      <line className="numberline-track" x1="30" y1="80" x2="625" y2="80" />
      {Array.from({ length: 11 }, (_, number) => <g key={number}>
        <line className="numberline-tick" x1={tickX(number)} y1="72" x2={tickX(number)} y2="89" />
        <text className="numberline-label" x={tickX(number)} y="116">{number}</text>
      </g>)}
      {Array.from({ length: jumps }, (_, index) => {
        const from = start + index * jumpSize;
        const to = from + jumpSize;
        const x1 = tickX(from);
        const x2 = tickX(to);
        const direction = x2 >= x1 ? 1 : -1;
        const arcHeight = 42 + (index % 2) * 8;
        return <g key={index}>
          <path className="numberline-hop" d={`M ${x1} 73 Q ${(x1 + x2) / 2} ${80 - arcHeight} ${x2} 73`} markerEnd="url(#numberline-arrow)" />
          <text className="numberline-hop-label" x={(x1 + x2) / 2} y={67 - arcHeight}>{Math.abs(jumpSize)}</text>
          {direction < 0 && <circle className="numberline-start" cx={x1} cy="80" r="5" />}
        </g>;
      })}
    </svg>
    <p>{operation === "add" ? `Start at ${problem.left}, then hop ${problem.right} forward.` : operation === "subtract" ? `Start at ${problem.left}, then hop ${problem.right} back.` : operation === "multiply" ? `${problem.left} equal jumps of ${problem.right}.` : `Count ${problem.right} at a time to share ${problem.left}.`}</p>
  </div>;
}

function TenFrameModel({ operation, problem }: { operation: Operation; problem: MathProblem }) {
  const total = operation === "subtract" ? problem.left : operation === "divide" ? problem.left : problem.answer;
  return <div className="ten-frame-board" role="img" aria-label={`${problem.left} ${operationSymbol(operation)} ${problem.right} shown with ten-frame counters`}>
    <div className="ten-frame-cells">{Array.from({ length: 10 }, (_, index) => {
      let color = "empty";
      if (operation === "add" && index < total) color = index < problem.left ? "blue" : "orange";
      if (operation === "subtract" && index < total) color = index < problem.answer ? "blue" : "orange";
      if (operation === "multiply" && index < total) color = `group-${Math.floor(index / problem.right) % groupColors.length}`;
      if (operation === "divide" && index < total) color = `group-${Math.floor(index / problem.answer) % groupColors.length}`;
      return <span className={`ten-frame-cell ${color}`} key={index}>{index < total && <i aria-hidden="true" />}</span>;
    })}</div>
    <p>{operation === "add" ? `${problem.left} blue + ${problem.right} orange makes ${problem.answer}.` : operation === "subtract" ? `${problem.left} counters. Take away ${problem.right}; ${problem.answer} stay.` : operation === "multiply" ? `${problem.left} equal groups of ${problem.right} fill ${problem.answer} spaces.` : `${problem.left} counters share equally into ${problem.right} groups.`}</p>
  </div>;
}

function PartWholeModel({ operation, problem, revealed }: { operation: Operation; problem: MathProblem; revealed: boolean }) {
  const first = operation === "subtract" ? problem.answer : operation === "divide" ? problem.right : problem.left;
  const second = operation === "subtract" ? problem.right : operation === "divide" ? problem.answer : problem.right;
  const whole = operation === "subtract" || operation === "divide" ? problem.left : problem.answer;
  const parts = operation === "divide" ? Array.from({ length: problem.right }, () => problem.answer) : [first, second];
  return <div className="part-whole-board" role="img" aria-label={`${problem.left} ${operationSymbol(operation)} ${problem.right} shown as parts of a whole`}>
    <div className="whole-bar">{parts.map((part, index) => <span style={{ flexGrow: part }} className={`bar-part ${index % 2 === 0 ? "blue" : "orange"}`} key={index}>{part}</span>)}</div>
    <div className="bar-brace"><span>{revealed ? whole : "?"}</span></div>
    <p>{operation === "subtract" ? `${problem.left} is the whole. One part is ${problem.right}.` : operation === "divide" ? `Share ${problem.left} as ${problem.right} equal parts.` : `${first} and ${second} are parts of one whole.`}</p>
  </div>;
}

function ArrayModel({ problem }: { problem: MathProblem }) {
  return <div className="array-board" role="img" aria-label={`${problem.left} rows of ${problem.right} make ${problem.answer}`}>
    <div className="array-grid" style={{ gridTemplateColumns: `repeat(${problem.right}, minmax(24px, 52px))` }}>
      {Array.from({ length: problem.answer }, (_, index) => <span style={{ background: groupColors[Math.floor(index / problem.right) % groupColors.length] }} key={index} />)}
    </div>
    <p>{problem.left} rows × {problem.right} in each row = {problem.answer}</p>
  </div>;
}

function StoryModel({ operation, problem }: { operation: Operation; problem: MathProblem }) {
  const scenes = {
    add: { first: "A basket has", second: "mangoes join it.", firstIcon: "🥭", secondIcon: "🍊", question: "How many mangoes are there now?" },
    subtract: { first: "There are", second: "fly away.", firstIcon: "🐦", secondIcon: "🪽", question: "How many birds stay?" },
    multiply: { first: "There are", second: "apples in each basket.", firstIcon: "🧺", secondIcon: "🍎", question: "How many apples altogether?" },
    divide: { first: "Share", second: "apples equally between", firstIcon: "🍎", secondIcon: "🧺", question: "How many apples in each basket?" },
  }[operation];
  const groups = operation === "multiply" ? problem.left : operation === "divide" ? problem.right : 1;
  const items = operation === "add" ? problem.right : operation === "subtract" ? problem.right : operation === "multiply" ? problem.right : problem.left;
  return <div className="story-scene" role="img" aria-label={`${problem.left} ${operationSymbol(operation)} ${problem.right} story picture`}>
    <div className="story-illustration">
      <div className="story-group"><span>{scenes.firstIcon}</span>{Array.from({ length: operation === "add" || operation === "subtract" ? problem.left : groups }, (_, index) => <i key={index}>{operation === "multiply" || operation === "divide" ? scenes.secondIcon : ""}</i>)}</div>
      <b aria-hidden="true">{operationSymbol(operation)}</b>
      <div className="story-group"><span>{operation === "multiply" || operation === "divide" ? scenes.secondIcon : scenes.firstIcon}</span>{Array.from({ length: items }, (_, index) => <i key={index}>{operation === "multiply" || operation === "divide" ? "" : scenes.secondIcon}</i>)}</div>
    </div>
    <p>{operation === "add" ? `${scenes.first} ${problem.left}. ${problem.right} ${scenes.second}` : operation === "subtract" ? `${scenes.first} ${problem.left} birds. ${problem.right} ${scenes.second}` : operation === "multiply" ? `${scenes.first} ${problem.left} baskets with ${problem.right} ${scenes.second}` : `${scenes.first} ${problem.left} ${scenes.second} ${problem.right} baskets.`}</p>
    <strong>{scenes.question}</strong>
  </div>;
}
