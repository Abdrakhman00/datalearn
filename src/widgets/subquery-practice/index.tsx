"use client";

import { useMemo, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { getLocalized, t, type TranslationKey } from "@/lib/i18n";
import type { Locale, LocalizedText } from "@/types/content";
import Cte from "@/widgets/cte";
import Subquery from "@/widgets/subquery";
import WindowWidget from "@/widgets/window";
import {
  askLabel,
  formatCell,
  gradeChoose,
  gradeRows,
  gradeValue,
  resultText,
  rowCandidates,
  specSql,
  type ChoiceVerdict,
  type ChooseGrade,
  type PracticeSpec,
  type RowsGrade,
  type RowVerdict,
  type ValueGrade,
} from "@/widgets/subquery-practice/logic";

export interface SubqueryPracticeProps {
  locale: Locale;
  /** "rows": tick the rows `spec` returns. "value": type the one value it returns. "choose": tick every option that returns what `solution` returns. */
  mode: "rows" | "value" | "choose";
  task?: LocalizedText;
  /** rows / value: the query. */
  spec?: PracticeSpec;
  /** choose: the queries to judge. */
  options?: PracticeSpec[];
  /** choose: a reference query that returns the right answer. */
  solution?: PracticeSpec;
  hint?: LocalizedText;
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const buttonPrimary = `rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover motion-reduce:transition-none ${focusRing}`;
const buttonSecondary = `rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-accent hover:text-accent motion-reduce:transition-none ${focusRing}`;

/** Verdict marks: icon + color + text, never color alone. */
type Mark = { icon: string; badge: string; row: string };
const MARK: Record<"correct" | "missed" | "extra", Mark> = {
  correct: { icon: "✓", badge: "bg-matched text-on-status", row: "bg-matched-soft" },
  missed: { icon: "!", badge: "bg-kept text-on-status", row: "bg-kept-soft" },
  extra: { icon: "✗", badge: "bg-skipped text-on-skipped", row: "" },
};
const ROW_LABEL: Record<"correct" | "missed" | "extra", TranslationKey> = {
  correct: "sp.v.correct",
  missed: "sp.v.missed",
  extra: "sp.v.extra",
};
const CHOICE_LABEL: Record<"correct" | "missed" | "extra", TranslationKey> = {
  correct: "sp.c.correct",
  missed: "sp.c.missed",
  extra: "sp.c.extra",
};

export default function SubqueryPractice({ mode, ...props }: SubqueryPracticeProps) {
  if (mode === "rows" && props.spec) return <Rows {...props} spec={props.spec} />;
  if (mode === "value" && props.spec) return <Value {...props} spec={props.spec} />;
  if (mode === "choose" && props.options && props.solution) return <Choose {...props} options={props.options} solution={props.solution} />;
  return null;
}

// ---------------------------------------------------------------- pieces

const KEYWORD_SPLIT =
  /\b(WITH|SELECT|FROM|WHERE|GROUP BY|AS|NOT IN|NOT EXISTS|EXISTS|IN|AND|OR|COUNT|SUM|AVG|MIN|MAX|IS NOT NULL|IS NULL|OVER|PARTITION BY|ORDER BY|DESC|ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW|ROW_NUMBER|DENSE_RANK|RANK|LAG|LEAD)\b/;

function SqlText({ lines }: { lines: string[] }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-line bg-code py-3 text-sm leading-7 text-code-fg">
      <code className="block font-mono">
        {lines.map((line, li) => (
          <span key={li} className="block px-4 whitespace-pre">
            {line.split(KEYWORD_SPLIT).map((part, i) =>
              i % 2 === 1 ? (
                <span key={i} className="font-semibold text-code-keyword">
                  {part}
                </span>
              ) : (
                part
              ),
            )}
          </span>
        ))}
      </code>
    </pre>
  );
}

function Header({ kind, task, locale }: { kind: TranslationKey; task?: LocalizedText; locale: Locale }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, kind)}</p>
      {task && <p className="mt-2 text-lg font-medium text-fg">{getLocalized(task, locale)}</p>}
    </div>
  );
}

function Badge({ mark, label }: { mark: Mark; label: string }) {
  return (
    <span title={label} className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[0.7rem] font-bold ${mark.badge}`}>
      <span aria-hidden>{mark.icon}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function Feedback({ correct, body, children, locale }: { correct: boolean; body: string; children?: ReactNode; locale: Locale }) {
  return (
    <div className={`rounded-xl p-4 ${correct ? "bg-accent-soft ring-1 ring-accent" : "bg-surface-2"}`}>
      <p className="font-semibold text-fg">
        <span aria-hidden>{correct ? "✓ " : "✗ "}</span>
        {t(locale, correct ? "practice.correct" : "practice.notYet")}
      </p>
      <p className="mt-1 text-sm text-fg-muted">{body}</p>
      {children}
    </div>
  );
}

function Hint({ hint, locale }: { hint?: LocalizedText; locale: Locale }) {
  const [open, setOpen] = useState(false);
  if (!hint) return null;
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={buttonSecondary}>
        {t(locale, open ? "practice.hideHint" : "practice.hint")}
      </button>
      {open && <p className="basis-full rounded-xl border border-dashed border-line-strong p-4 text-sm leading-6 text-fg">{getLocalized(hint, locale)}</p>}
    </>
  );
}

/** The matching visualizer, run on the task's query. */
function Watch({ spec, locale }: { spec: PracticeSpec; locale: Locale }) {
  if (spec.widget === "subquery") return <Subquery locale={locale} outer={spec.outer} inner={spec.inner} query={spec.query} />;
  if (spec.widget === "window") return <WindowWidget locale={locale} dataset={spec.dataset} query={spec.query} />;
  return <Cte locale={locale} source={spec.source} query={spec.query} />;
}

// ---------------------------------------------------------------- rows

type TaskProps = Omit<SubqueryPracticeProps, "mode">;

function Rows({ locale, task, spec, hint }: TaskProps & { spec: PracticeSpec }) {
  const sql = useMemo(() => specSql(spec), [spec]);
  const { candidates } = useMemo(() => rowCandidates(spec), [spec]);
  const [ticked, setTicked] = useState<boolean[]>(() => candidates.map(() => false));
  const [grade, setGrade] = useState<RowsGrade | null>(null);
  const [watching, setWatching] = useState(false);

  function check() {
    const g = gradeRows(spec, ticked);
    setGrade(g);
    trackEvent("practice_checked", { kind: "subquery-rows", correct: g.correct });
  }

  function retry() {
    setGrade(null);
    setWatching(false);
  }

  return (
    <section aria-label={t(locale, "practice.predict")} className="space-y-4 rounded-2xl border border-line p-4 sm:p-6">
      <Header kind="practice.predict" task={task} locale={locale} />
      <SqlText lines={sql} />
      <p className="text-sm text-fg-muted">{t(locale, "sp.rows.instructions")}</p>

      <ul className="grid gap-2 sm:grid-cols-2">
        {candidates.map((c, i) => {
          const v: RowVerdict | undefined = grade?.verdicts[i];
          const mark = v && v !== "neutral" ? MARK[v] : null;
          return (
            <li key={i}>
              <label
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm text-fg ${
                  mark ? `${mark.row} border-line` : ticked[i] ? "border-accent bg-accent-soft" : "border-line"
                } ${grade ? "cursor-default" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={ticked[i]}
                  disabled={!!grade}
                  onChange={(e) => setTicked((prev) => prev.map((x, j) => (j === i ? e.target.checked : x)))}
                  aria-label={t(locale, "sp.include", { label: c.label })}
                  className={`h-4 w-4 accent-accent ${focusRing}`}
                />
                <span className="flex-1 font-mono">{c.label}</span>
                {mark && v && v !== "neutral" && <Badge mark={mark} label={t(locale, ROW_LABEL[v])} />}
              </label>
            </li>
          );
        })}
      </ul>

      <div aria-live="polite">
        {grade && (
          <Feedback
            correct={grade.correct}
            body={grade.correct ? t(locale, "sp.rows.correctBody") : t(locale, "sp.rows.summary", { right: grade.right, total: candidates.length })}
            locale={locale}
          >
            {!grade.correct && <VerdictLegend labels={ROW_LABEL} locale={locale} />}
          </Feedback>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {grade ? (
          <>
            {!grade.correct && (
              <button type="button" onClick={retry} className={buttonSecondary}>
                {t(locale, "practice.retry")}
              </button>
            )}
            <button type="button" aria-expanded={watching} onClick={() => setWatching((w) => !w)} className={buttonPrimary}>
              {t(locale, watching ? "practice.hideWatch" : "practice.watch")}
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={check} className={buttonPrimary}>
              {t(locale, "practice.check")}
            </button>
            <Hint hint={hint} locale={locale} />
          </>
        )}
      </div>

      {watching && <Watch spec={spec} locale={locale} />}
    </section>
  );
}

function VerdictLegend({ labels, locale }: { labels: Record<"correct" | "missed" | "extra", TranslationKey>; locale: Locale }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-fg-muted">
      {(Object.keys(MARK) as (keyof typeof MARK)[]).map((v) => (
        <li key={v} className="flex items-center gap-2">
          <span aria-hidden className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold ${MARK[v].badge}`}>
            {MARK[v].icon}
          </span>
          {t(locale, labels[v])}
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------- value

function Value({ locale, task, spec, hint }: TaskProps & { spec: PracticeSpec }) {
  const sql = useMemo(() => specSql(spec), [spec]);
  const ask = useMemo(() => askLabel(spec), [spec]);
  const [answer, setAnswer] = useState("");
  const [grade, setGrade] = useState<ValueGrade | null>(null);
  const [watching, setWatching] = useState(false);

  function check() {
    const g = gradeValue(spec, answer);
    setGrade(g);
    trackEvent("practice_checked", { kind: "subquery-value", correct: g.correct });
  }

  function retry() {
    setGrade(null);
    setWatching(false);
  }

  return (
    <section aria-label={t(locale, "practice.predict")} className="space-y-4 rounded-2xl border border-line p-4 sm:p-6">
      <Header kind="practice.predict" task={task} locale={locale} />
      <SqlText lines={sql} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!grade) check();
        }}
        className="space-y-2"
      >
        <label className="block text-sm text-fg-muted">
          {ask ? t(locale, "sp.value.cellInstructions", ask) : t(locale, "sp.value.instructions")}
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={answer}
            disabled={!!grade}
            onChange={(e) => setAnswer(e.target.value)}
            className={`mt-2 block h-11 w-40 rounded-lg border bg-surface px-3 font-mono text-base text-fg disabled:opacity-60 ${focusRing} ${
              grade ? (grade.correct ? "border-matched" : "border-kept") : "border-line"
            }`}
          />
        </label>
      </form>

      <div aria-live="polite">
        {grade && (
          <Feedback
            correct={grade.correct}
            body={grade.correct ? t(locale, "sp.value.correctBody") : t(locale, "sp.value.wrong", { value: formatCell(grade.expected) })}
            locale={locale}
          />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {grade ? (
          <>
            {!grade.correct && (
              <button type="button" onClick={retry} className={buttonSecondary}>
                {t(locale, "practice.retry")}
              </button>
            )}
            <button type="button" aria-expanded={watching} onClick={() => setWatching((w) => !w)} className={buttonPrimary}>
              {t(locale, watching ? "practice.hideWatch" : "practice.watch")}
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={check} className={buttonPrimary}>
              {t(locale, "practice.check")}
            </button>
            <Hint hint={hint} locale={locale} />
          </>
        )}
      </div>

      {watching && <Watch spec={spec} locale={locale} />}
    </section>
  );
}

// ---------------------------------------------------------------- choose

function Choose({ locale, task, options, solution, hint }: TaskProps & { options: PracticeSpec[]; solution: PracticeSpec }) {
  const sqls = useMemo(() => options.map(specSql), [options]);
  const [ticked, setTicked] = useState<boolean[]>(() => options.map(() => false));
  const [grade, setGrade] = useState<ChooseGrade | null>(null);

  function check() {
    const g = gradeChoose(options, solution, ticked);
    setGrade(g);
    trackEvent("practice_checked", { kind: "subquery-choose", correct: g.correct });
  }

  const right = grade ? grade.verdicts.filter((v) => v === "correct" || v === "neutral").length : 0;

  return (
    <section aria-label={t(locale, "sp.choose")} className="space-y-4 rounded-2xl border border-line p-4 sm:p-6">
      <Header kind="sp.choose" task={task} locale={locale} />
      <p className="text-sm text-fg-muted">{t(locale, "sp.choose.instructions")}</p>

      <ol className="space-y-3">
        {options.map((_, i) => {
          const v: ChoiceVerdict | undefined = grade?.verdicts[i];
          const mark = v && v !== "neutral" ? MARK[v] : null;
          const result = grade?.results[i];
          const n = i + 1;
          return (
            <li key={i} className={`space-y-3 rounded-xl border p-3 sm:p-4 ${ticked[i] && !grade ? "border-accent" : "border-line"} ${mark ? mark.row : ""}`}>
              <label className={`flex items-center gap-3 text-sm font-medium text-fg ${grade ? "" : "cursor-pointer"}`}>
                <input
                  type="checkbox"
                  checked={ticked[i]}
                  disabled={!!grade}
                  onChange={(e) => setTicked((prev) => prev.map((x, j) => (j === i ? e.target.checked : x)))}
                  aria-label={t(locale, "sp.choose.tick", { n })}
                  className={`h-4 w-4 accent-accent ${focusRing}`}
                />
                <span className="flex-1">{t(locale, "sp.choose.option", { n })}</span>
                {mark && v && v !== "neutral" && <Badge mark={mark} label={t(locale, CHOICE_LABEL[v])} />}
              </label>
              <SqlText lines={sqls[i]} />
              {grade && result && (
                <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
                  <span className="font-medium text-fg">
                    <span aria-hidden>{grade.isRight[i] ? "✓ " : "✗ "}</span>
                    {t(locale, grade.isRight[i] ? "sp.choose.right" : "sp.choose.wrong")}
                  </span>
                  <span className="font-mono text-xs text-fg-muted">
                    {result.rows.length ? resultText(result).join("; ") : t(locale, "sp.choose.empty")}
                  </span>
                </p>
              )}
            </li>
          );
        })}
      </ol>

      <div aria-live="polite">
        {grade && (
          <Feedback
            correct={grade.correct}
            body={grade.correct ? t(locale, "sp.choose.correctBody") : t(locale, "sp.choose.summary", { right, total: options.length })}
            locale={locale}
          >
            <p className="mt-2 font-mono text-xs text-fg-muted">
              {t(locale, "sp.choose.expected")} {grade.expected.rows.length ? resultText(grade.expected).join("; ") : t(locale, "sp.choose.empty")}
            </p>
            {!grade.correct && <VerdictLegend labels={CHOICE_LABEL} locale={locale} />}
          </Feedback>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {grade ? (
          !grade.correct && (
            <button type="button" onClick={() => setGrade(null)} className={buttonSecondary}>
              {t(locale, "practice.retry")}
            </button>
          )
        ) : (
          <>
            <button type="button" onClick={check} className={buttonPrimary}>
              {t(locale, "practice.check")}
            </button>
            <Hint hint={hint} locale={locale} />
          </>
        )}
      </div>
    </section>
  );
}

