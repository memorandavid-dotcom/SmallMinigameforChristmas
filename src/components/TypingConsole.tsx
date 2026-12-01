import { useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, Lightbulb } from 'lucide-react';
import type { DifficultyMode, TypingPromptMetrics } from '../game/types';
import {
  computeWordBreakdown,
  createEmptyPromptMetrics,
  evaluateTypingBuffer,
} from '../game/typingEngine';
import { audioEngine } from '../game/audioEngine';

interface TypingConsoleProps {
  promptKey: string;
  targetText: string;
  difficulty: DifficultyMode;
  disabled: boolean;
  label: string;
  helperText?: string;
  onPromptComplete: (metrics: TypingPromptMetrics) => void;
  onLiveStatsChange?: (stats: {
    wpm: number;
    cpm: number;
    accuracyPct: number;
    corrections: number;
  }) => void;
}

export function TypingConsole({
  promptKey,
  targetText,
  difficulty,
  disabled,
  label,
  helperText,
  onPromptComplete,
  onLiveStatsChange,
}: TypingConsoleProps) {
  const [typed, setTyped] = useState('');
  const [shake, setShake] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showHint, setShowHint] = useState(difficulty === 'normal');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const metricsRef = useRef<TypingPromptMetrics>(createEmptyPromptMetrics(targetText.length));
  const startTimeRef = useRef<number | null>(null);
  const lastWordTimeRef = useRef<number | null>(null);
  const mistakeIndicesRef = useRef<Set<number>>(new Set());
  const prevTypedLenRef = useRef(0);
  const completedRef = useRef(false);

  // Reset buffer when prompt changes
  useEffect(() => {
    setTyped('');
    setShake(false);
    metricsRef.current = createEmptyPromptMetrics(targetText.length);
    startTimeRef.current = null;
    lastWordTimeRef.current = null;
    mistakeIndicesRef.current = new Set();
    prevTypedLenRef.current = 0;
    completedRef.current = false;

    if (!disabled) {
      window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 20);
    }
  }, [promptKey, targetText, disabled]);

  // Refocus when unhiding / resuming
  useEffect(() => {
    if (!disabled && !completedRef.current) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [disabled]);

  const evaluation = useMemo(
    () => evaluateTypingBuffer(targetText, typed, difficulty),
    [targetText, typed, difficulty]
  );

  // Progress & Next Word Hint
  const progressPct = Math.min(
    100,
    Math.round((Math.min(typed.length, targetText.length) / Math.max(1, targetText.length)) * 100)
  );
  const targetWords = useMemo(() => targetText.split(/\s+/).filter(Boolean), [targetText]);
  const currentWordIdx = useMemo(() => {
    const prefix = typed.trimStart();
    if (!prefix) return 0;
    const spaces = (typed.match(/\s+/g) ?? []).length;
    return Math.min(targetWords.length - 1, spaces);
  }, [typed, targetWords.length]);
  const nextWordHint = targetWords[currentWordIdx] ?? '';

  const emitLiveStats = (currentTyped: string) => {
    if (!onLiveStatsChange) return;
    const now = performance.now();
    const elapsedSec = startTimeRef.current
      ? Math.max(1.2, (now - startTimeRef.current) / 1000)
      : 1.2;
    const evalNow = evaluateTypingBuffer(targetText, currentTyped, difficulty);
    const mins = Math.max(elapsedSec / 60, 1 / 60);
    const cpm = Math.round(evalNow.correctCount / mins);
    const wpm = Math.round(evalNow.correctCount / 5 / mins);
    const totalEvents = Math.max(
      1,
      evalNow.correctCount + metricsRef.current.firstAttemptMistakes
    );
    const accuracyPct = Math.round((evalNow.correctCount / totalEvents) * 100);
    onLiveStatsChange({
      wpm,
      cpm,
      accuracyPct,
      corrections: metricsRef.current.corrections,
    });
  };

  const handleChange = (nextValue: string) => {
    if (disabled || completedRef.current) return;
    const now = performance.now();
    if (startTimeRef.current === null && nextValue.length > 0) {
      startTimeRef.current = now;
      lastWordTimeRef.current = now;
    }

    const prevLen = prevTypedLenRef.current;

    if (nextValue.length < prevLen) {
      const deletedCount = prevLen - nextValue.length;
      metricsRef.current.backspaces += deletedCount;
      if (evaluation.hasActiveError) {
        metricsRef.current.corrections += 1;
      }
      prevTypedLenRef.current = nextValue.length;
      setTyped(nextValue);
      emitLiveStats(nextValue);
      return;
    }

    const bounded = nextValue.slice(0, targetText.length + 1);
    const newIndex = bounded.length - 1;
    const addedChar = bounded[newIndex];
    const targetChar = targetText[newIndex];

    if (targetChar !== undefined && addedChar !== undefined) {
      const singleEval = evaluateTypingBuffer(
        targetText.slice(0, bounded.length),
        bounded,
        difficulty
      );
      const lastState = singleEval.chars[newIndex];
      const isMatch =
        lastState?.status === 'correct' ||
        (difficulty === 'normal' && lastState?.status === 'case_mismatch');

      if (isMatch) {
        audioEngine.playKeyType(true);
        if (targetChar === ' ' && lastWordTimeRef.current !== null) {
          metricsRef.current.wordDurationsMs.push(now - lastWordTimeRef.current);
          lastWordTimeRef.current = now;
        }
      } else {
        audioEngine.playKeyType(false);
        setShake(true);
        window.setTimeout(() => setShake(false), 220);

        if (!mistakeIndicesRef.current.has(newIndex)) {
          mistakeIndicesRef.current.add(newIndex);
          metricsRef.current.firstAttemptMistakes += 1;
        }
        if (lastState?.status === 'punctuation_mismatch' || lastState?.status === 'case_mismatch') {
          metricsRef.current.grammarPunctuationMistakes += 1;
        } else {
          metricsRef.current.spellingMistakes += 1;
        }
      }
    }

    prevTypedLenRef.current = bounded.length;
    setTyped(bounded);
    emitLiveStats(bounded);

    const finalEval = evaluateTypingBuffer(targetText, bounded, difficulty);
    if (finalEval.isComplete && !completedRef.current) {
      completedRef.current = true;
      const elapsedSec = startTimeRef.current
        ? Math.max(1.0, (now - startTimeRef.current) / 1000)
        : 1.0;
      if (lastWordTimeRef.current !== null) {
        metricsRef.current.wordDurationsMs.push(now - lastWordTimeRef.current);
      }
      const words = computeWordBreakdown(targetText, bounded, difficulty);
      const finalMetrics: TypingPromptMetrics = {
        ...metricsRef.current,
        promptLength: targetText.length,
        correctChars: finalEval.correctCount,
        wrongChars: finalEval.wrongCount,
        caseMismatches: finalEval.caseMismatchCount,
        punctuationMismatches: finalEval.punctuationMismatchCount,
        elapsedSec,
        completedWords: words.correctWords,
        incorrectWords: words.incorrectWords,
      };
      audioEngine.playPromptComplete();
      onPromptComplete(finalMetrics);
    }
  };

  return (
    <div
      className={`rounded-xl border border-[#5c3e2c] bg-[#211510] p-5 shadow-md ${
        shake ? 'animate-hit-shake border-red-500/80' : ''
      }`}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#cbb59d]">
        <span className="font-semibold tracking-wide text-[#f1c47b]">{label}</span>
        <div className="flex items-center gap-2.5">
          <span className="font-mono-tabular">
            Word {currentWordIdx + 1}/{Math.max(1, targetWords.length)} · {progressPct}%
          </span>

          {difficulty === 'normal' && (
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="flex items-center gap-1 rounded border border-[#4d3425] bg-[#170f0c] px-2 py-0.5 text-[11px] text-[#e8d5be] hover:border-[#e6a64c]"
            >
              <Lightbulb className="h-3 w-3 text-[#f1c47b]" aria-hidden="true" />
              <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowTutorial((t) => !t)}
            aria-label="How typing works"
            className="flex items-center gap-1 rounded border border-[#4d3425] bg-[#170f0c] px-2 py-0.5 text-[11px] text-[#e8d5be] hover:border-[#e6a64c]"
          >
            <HelpCircle className="h-3 w-3 text-[#f1c47b]" aria-hidden="true" />
            <span>Help</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-[#130b08]">
        <div
          className="h-full bg-[#e6a64c] transition-all duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Collapsible Short Typing Tutorial */}
      {showTutorial && (
        <div className="mb-3 rounded-lg border border-[#4b3324] bg-[#160e0a] px-3.5 py-2.5 text-xs leading-relaxed text-[#dfd0bc]">
          <strong className="text-[#f1c47b]">How Typing Works: </strong>
          Type the highlighted phrase below. Green means right, red marks a slip—press Backspace
          anytime to correct it.{' '}
          {difficulty === 'normal'
            ? 'In Normal Mode, capitals and trailing periods are optional.'
            : 'In Extra Baked Mode, exact capitals and punctuation are required.'}
        </div>
      )}

      {/* Live Character Highlight Display */}
      <div
        onClick={() => inputRef.current?.focus()}
        className="mb-3 cursor-text rounded-lg border border-[#3e2a1e] bg-[#150d0a] px-4 py-4 font-mono text-lg leading-relaxed tracking-wide select-none sm:text-xl"
        data-testid="typing-target-display"
      >
        {evaluation.chars.map((c, idx) => {
          const isCursor = idx === typed.length;
          let colorClass = 'text-[#8c7765]';
          if (c.status === 'correct') {
            colorClass = 'text-emerald-400';
          } else if (c.status === 'case_mismatch') {
            colorClass =
              difficulty === 'normal'
                ? 'text-emerald-300'
                : 'text-red-400 bg-red-950/60 underline decoration-red-400';
          } else if (c.status === 'punctuation_mismatch' || c.status === 'wrong') {
            colorClass = 'text-red-400 bg-red-950/60 underline decoration-red-400';
          }

          return (
            <span
              key={idx}
              className={`${colorClass} ${
                isCursor ? 'border-b-2 border-[#f3c677] text-[#fff6eb]' : ''
              }`}
            >
              {c.targetChar}
            </span>
          );
        })}
        {typed.length > targetText.length && (
          <span className="bg-red-950/80 text-red-400 underline">
            {typed.slice(targetText.length)}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={`typing-input-${promptKey}`} className="sr-only">
          {label}
        </label>
        <input
          ref={inputRef}
          id={`typing-input-${promptKey}`}
          data-testid="typing-input"
          type="text"
          value={typed}
          disabled={disabled}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={
            disabled ? 'Hidden — exit hiding spot to keep cooking' : 'Type the step above...'
          }
          className="w-full rounded-lg border border-[#614431] bg-[#140c09] px-4 py-3 font-mono text-base text-[#fff5e8] placeholder-[#755e4d] focus:border-[#e6a64c] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#b59d84]">
          <span>
            {evaluation.hasActiveError
              ? 'Typo! Press Backspace to fix it.'
              : helperText ??
                (difficulty === 'normal'
                  ? 'Lowercase works fine here—keep a steady pace.'
                  : 'Exact capitalization and punctuation required.')}
          </span>
          {difficulty === 'normal' && showHint && nextWordHint && !evaluation.hasActiveError && (
            <span className="font-mono-tabular text-[#f1c47b]">
              Next word: <strong>{nextWordHint}</strong>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
