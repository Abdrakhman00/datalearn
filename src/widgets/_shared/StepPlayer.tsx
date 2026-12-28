"use client";

// Reusable step controls for any trace-based widget. Knows nothing about
// what the steps mean: it only moves `currentStep` between 0 and totalSteps-1.

import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";

const SPEEDS = [0.5, 1, 2] as const;
type Speed = (typeof SPEEDS)[number];

export interface StepPlayerProps {
  totalSteps: number;
  /** 0-based. */
  currentStep: number;
  onStepChange: (step: number) => void;
  locale: Locale;
  /** Keyboard shortcuts work only while focus is inside this element (default: the player). */
  scopeRef?: RefObject<HTMLElement | null>;
  /** Time per step at 1x speed. */
  baseIntervalMs?: number;
}

const btn =
  "inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-fg transition-colors hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none";

export default function StepPlayer({
  totalSteps,
  currentStep,
  onStepChange,
  locale,
  scopeRef,
  baseIntervalMs = 2000,
}: StepPlayerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);

  const last = Math.max(0, totalSteps - 1);
  const atStart = currentStep <= 0;
  const atEnd = currentStep >= last;

  // Manual navigation always pauses playback.
  const go = (step: number) => {
    setPlaying(false);
    onStepChange(Math.min(last, Math.max(0, step)));
  };
  const reset = () => go(0);
  const prev = () => go(currentStep - 1);
  const next = () => go(currentStep + 1);
  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (atEnd) onStepChange(0); // replay from the start
    setPlaying(true);
  };

  // Auto-advance; pauses itself on reaching the last step.
  useEffect(() => {
    if (!playing || currentStep >= last) return;
    const id = window.setTimeout(() => {
      const target = currentStep + 1;
      if (target >= last) setPlaying(false);
      onStepChange(target);
    }, baseIntervalMs / speed);
    return () => window.clearTimeout(id);
  }, [playing, currentStep, last, speed, baseIntervalMs, onStepChange]);

  // Keyboard: ← → step, Space play/pause, only while the widget has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const scope = scopeRef?.current ?? rootRef.current;
      if (!scope || !scope.contains(document.activeElement)) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      } else if (e.key === " " && !target.closest("button, a")) {
        // On a focused button, Space keeps its native meaning (press that button).
        e.preventDefault();
        togglePlay();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const onBarClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    go(Math.floor(ratio * totalSteps));
  };

  const progress = totalSteps > 1 ? (currentStep / last) * 100 : 100;
  const label = (key: TranslationKey) => t(locale, key);

  // Rendered in one of two places depending on screen width; the other copy is display:none.
  const speedGroup = (className: string) => (
    <div role="group" aria-label={label("player.speed")} className={`gap-1 ${className}`}>
      {SPEEDS.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => setSpeed(s)}
          aria-pressed={speed === s}
          className={`h-8 rounded-md px-2.5 font-mono text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none ${
            speed === s ? "bg-accent-soft text-accent" : "text-fg-muted hover:text-fg"
          }`}
        >
          {s}x
        </button>
      ))}
    </div>
  );

  return (
    <div ref={rootRef} role="group" aria-label={label("player.controls")} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={reset} disabled={atStart} className={btn} title={label("player.reset")}>
            <span aria-hidden>↺</span>
            <span className="sr-only">{label("player.reset")}</span>
          </button>
          <button type="button" onClick={prev} disabled={atStart} className={btn} title={label("player.previous")}>
            <span aria-hidden>‹</span>
            <span className="sr-only">{label("player.previous")}</span>
          </button>
          <button
            type="button"
            onClick={togglePlay}
            aria-pressed={playing}
            className={`${btn} min-w-24 border-accent bg-accent text-accent-fg hover:bg-accent-hover hover:text-accent-fg`}
          >
            <span aria-hidden>{playing ? "❚❚" : "▶"}</span>
            {label(playing ? "player.pause" : "player.play")}
          </button>
          <button type="button" onClick={next} disabled={atEnd} className={btn} title={label("player.next")}>
            <span aria-hidden>›</span>
            <span className="sr-only">{label("player.next")}</span>
          </button>
        </div>

        {speedGroup("hidden sm:flex")}
      </div>

      <div className="flex items-center gap-3">
        {/* Click to jump. Keyboard users have ← → instead. */}
        <div aria-hidden onClick={onBarClick} className="flex-1 cursor-pointer py-2">
          <div className="h-2 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <span className="shrink-0 text-xs tabular-nums text-fg-muted">
          {t(locale, "player.stepOf", { current: currentStep + 1, total: totalSteps })}
        </span>
        {/* Phones: speed sits on this row, so the player is two rows tall. */}
        {speedGroup("flex sm:hidden")}
      </div>
      <p className="hidden text-xs text-fg-muted sm:block">{label("player.keyboardHint")}</p>
    </div>
  );
}
