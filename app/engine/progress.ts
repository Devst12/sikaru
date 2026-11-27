"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "sikaru-learning-progress-v1";
const CHANGE_EVENT = "sikaru-progress-change";

export type ActivityProgress = { attempts: number; bestStars: number; updatedAt: string };
export type LearnerProgress = Record<string, ActivityProgress>;

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getServerSnapshot(): string {
  return "";
}

function parseProgress(value: string): LearnerProgress {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, ActivityProgress] => {
      const item = entry[1];
      return !!item && typeof item === "object"
        && Number.isInteger((item as ActivityProgress).attempts)
        && Number.isInteger((item as ActivityProgress).bestStars)
        && (item as ActivityProgress).bestStars >= 0
        && (item as ActivityProgress).bestStars <= 3
        && typeof (item as ActivityProgress).updatedAt === "string";
    }));
  } catch {
    return {};
  }
}

export function useLearnerProgress(): LearnerProgress {
  return parseProgress(useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot));
}

export function recordActivityResult(activityId: string, stars: number): void {
  if (!activityId || !Number.isInteger(stars) || stars < 0 || stars > 3) return;
  try {
    const current = parseProgress(getSnapshot());
    const previous = current[activityId];
    current[activityId] = {
      attempts: (previous?.attempts ?? 0) + 1,
      bestStars: Math.max(previous?.bestStars ?? 0, stars),
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Gameplay remains available if browser storage is disabled or full.
  }
}

export function downloadProgressBackup(): string | null {
  const snapshot = getSnapshot();
  return snapshot || null;
}

export function restoreProgressBackup(value: string): boolean {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return false;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return false;
  const entries = Object.entries(parsed);
  const valid = entries.every(([id, item]) => {
    if (!id || !item || typeof item !== "object") return false;
    const progress = item as Partial<ActivityProgress>;
    return Number.isInteger(progress.attempts) && (progress.attempts ?? -1) >= 0
      && Number.isInteger(progress.bestStars) && (progress.bestStars ?? -1) >= 0 && (progress.bestStars ?? 4) <= 3
      && typeof progress.updatedAt === "string" && Number.isFinite(Date.parse(progress.updatedAt));
  });
  if (!valid) return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  } catch {
    return false;
  }
}
