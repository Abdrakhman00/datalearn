"use client";

import { useId, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { getLocalized, t } from "@/lib/i18n";
import type { Locale, QuizStep as QuizStepData } from "@/types/content";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** One multiple-choice question: pick, check, read the explanation. */
export default function QuizStep({ step, locale }: { step: QuizStepData; locale: Locale }) {
  const name = useId();
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [needPick, setNeedPick] = useState(false);
  const correct = checked && picked === step.correctIndex;

  function check() {
    if (picked === null) {
      setNeedPick(true);
      return;
    }
    setChecked(true);
    trackEvent("quiz_answered", { correct: picked === step.correctIndex });
  }

  function retry() {
    setChecked(false);
    setPicked(null);
  }

  return (
    <fieldset className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <legend className="sr-only">{getLocalized(step.question, locale)}</legend>
      <p className="text-xs font-semibold tracking-wider text-accent uppercase" aria-hidden>
        {t(locale, "quiz.label")}
      </p>
      <p className="mt-2 text-lg font-medium text-fg" aria-hidden>
        {getLocalized(step.question, locale)}
      </p>

      <div className="mt-4 space-y-2">
        {step.options.map((option, i) => {
          const isPicked = picked === i;
          const isAnswer = i === step.correctIndex;
          const state = !checked ? (isPicked ? "picked" : "idle") : isAnswer ? "answer" : isPicked ? "wrong" : "idle";
          return (
            <label
              key={i}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-fg transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent motion-reduce:transition-none ${
                state === "picked"
                  ? "border-accent bg-accent-soft"
                  : state === "answer"
                    ? "border-accent ring-1 ring-accent"
                    : state === "wrong"
                      ? "border-line-strong bg-surface-2"
                      : "border-line hover:border-line-strong"
              } ${checked ? "cursor-default" : ""}`}
            >
              <input
                type="radio"
                name={name}
                checked={isPicked}
                disabled={checked}
                onChange={() => {
                  setPicked(i);
                  setNeedPick(false);
                }}
                className="h-4 w-4 shrink-0 accent-accent"
              />
              <span className="flex-1">{getLocalized(option, locale)}</span>
              {state === "answer" && (
                <span className="text-sm font-semibold text-fg">
                  <span aria-hidden>✓ </span>
                  {t(locale, "quiz.correct")}
                </span>
              )}
              {state === "wrong" && (
                <span className="text-sm font-semibold text-fg">
                  <span aria-hidden>✗ </span>
                  {t(locale, "quiz.incorrect")}
                </span>
              )}
            </label>
          );
        })}
      </div>

      <div aria-live="polite">
        {needPick && !checked && <p className="mt-3 text-sm text-fg-muted">{t(locale, "quiz.pickOne")}</p>}
        {checked && (
          <div className="mt-4 rounded-xl bg-surface-2 p-4 text-fg">
            <p className="font-semibold">{t(locale, correct ? "quiz.correct" : "quiz.incorrect")}</p>
            <p className="mt-1 leading-7 text-fg-muted">{getLocalized(step.explanation, locale)}</p>
          </div>
        )}
      </div>

      <div className="mt-4">
        {checked ? (
          !correct && (
            <button
              type="button"
              onClick={retry}
              className={`rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-accent hover:text-accent motion-reduce:transition-none ${focusRing}`}
            >
              {t(locale, "quiz.retry")}
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={check}
            className={`rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover motion-reduce:transition-none ${focusRing}`}
          >
            {t(locale, "quiz.check")}
          </button>
        )}
      </div>
    </fieldset>
  );
}
