"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void): () => void {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** True when the user asked for reduced motion. False on the server. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

interface Options {
  /** Time on each step. */
  intervalMs?: number;
  /** Extra time on the final frame before looping. */
  holdLastMs?: number;
}

/**
 * Autoplay loop for a widget's "preview" variant (marketing pages): steps
 * through a trace, restarts after the last frame, and pauses while hovered,
 * focused or scrolled out of view. With reduced motion it shows the final
 * frame and does not move. Not a player: previews have no controls.
 */
export function usePreviewLoop(totalSteps: number, { intervalMs = 2600, holdLastMs = 4500 }: Options = {}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const last = Math.max(totalSteps - 1, 0);
  const current = Math.min(step, last);
  const playing = !reduced && !hovered && !focused && visible;

  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(
      () => setStep((s) => (s >= last ? 0 : s + 1)),
      current >= last ? holdLastMs : intervalMs,
    );
    return () => window.clearTimeout(id);
  }, [playing, current, last, intervalMs, holdLastMs]);

  return {
    ref,
    step: reduced ? last : current,
    paused: !playing,
    handlers: {
      onPointerEnter: () => setHovered(true),
      onPointerLeave: () => setHovered(false),
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    },
  };
}
