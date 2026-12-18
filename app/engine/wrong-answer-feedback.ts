let flashTimer: number | undefined;

export function showWrongAnswerFeedback(): void {
  if (typeof window === "undefined") return;
  if ("vibrate" in navigator) navigator.vibrate?.([90, 35, 90]);
  const root = document.documentElement;
  root.classList.remove("wrong-answer-flash");
  void root.offsetWidth;
  root.classList.add("wrong-answer-flash");
  if (flashTimer !== undefined) window.clearTimeout(flashTimer);
  flashTimer = window.setTimeout(() => {
    root.classList.remove("wrong-answer-flash");
    flashTimer = undefined;
  }, 360);
}
