import type {
  AggregateTypingStats,
  CharEvalStatus,
  DifficultyMode,
  TypingCharState,
  TypingPromptMetrics,
} from './types';

const PUNCTUATION_REGEX = /[.,!?;:'"()-]/;
const OPTIONAL_TRAILING_PUNCT = /[.!?]+$/;

export function createEmptyPromptMetrics(promptLength: number): TypingPromptMetrics {
  return {
    promptLength,
    correctChars: 0,
    wrongChars: 0,
    caseMismatches: 0,
    punctuationMismatches: 0,
    spellingMistakes: 0,
    grammarPunctuationMistakes: 0,
    backspaces: 0,
    corrections: 0,
    firstAttemptMistakes: 0,
    elapsedSec: 0,
    completedWords: 0,
    incorrectWords: 0,
    wordDurationsMs: [],
  };
}

export function evaluateChar(
  targetChar: string,
  typedChar: string,
  _mode: DifficultyMode
): CharEvalStatus {
  if (typedChar === targetChar) {
    return 'correct';
  }
  if (targetChar.toLowerCase() === typedChar.toLowerCase()) {
    return 'case_mismatch';
  }
  if (PUNCTUATION_REGEX.test(targetChar) || PUNCTUATION_REGEX.test(typedChar)) {
    return 'punctuation_mismatch';
  }
  return 'wrong';
}

export function isCharAcceptedForCompletion(
  targetChar: string,
  typedChar: string,
  mode: DifficultyMode
): boolean {
  if (typedChar === targetChar) return true;
  if (mode === 'normal') {
    if (targetChar.toLowerCase() === typedChar.toLowerCase()) {
      return true;
    }
    // Allow space in place of hyphen or minor punctuation in Normal Mode
    if (
      (targetChar === '-' || targetChar === ',') &&
      (typedChar === ' ' || typedChar === targetChar)
    ) {
      return true;
    }
  }
  return false;
}

export function evaluateTypingBuffer(
  target: string,
  typed: string,
  mode: DifficultyMode
): {
  chars: TypingCharState[];
  isComplete: boolean;
  hasActiveError: boolean;
  correctCount: number;
  wrongCount: number;
  caseMismatchCount: number;
  punctuationMismatchCount: number;
} {
  const chars: TypingCharState[] = [];
  let correctCount = 0;
  let wrongCount = 0;
  let caseMismatchCount = 0;
  let punctuationMismatchCount = 0;
  let hasActiveError = false;

  for (let i = 0; i < target.length; i++) {
    const targetChar = target[i];
    if (i < typed.length) {
      const typedChar = typed[i];
      const status = evaluateChar(targetChar, typedChar, mode);
      chars.push({ targetChar, typedChar, status });
      if (status === 'correct') {
        correctCount++;
      } else if (status === 'case_mismatch') {
        caseMismatchCount++;
        if (mode === 'extra_baked') {
          hasActiveError = true;
          wrongCount++;
        } else {
          correctCount++;
        }
      } else if (status === 'punctuation_mismatch') {
        punctuationMismatchCount++;
        if (mode === 'normal' && isCharAcceptedForCompletion(targetChar, typedChar, mode)) {
          correctCount++;
        } else {
          wrongCount++;
          hasActiveError = true;
        }
      } else {
        wrongCount++;
        hasActiveError = true;
      }
    } else {
      chars.push({ targetChar, typedChar: null, status: 'pending' });
    }
  }

  // Normal mode allows omitting trailing punctuation (e.g. "." or "!")
  const effectiveTarget =
    mode === 'normal' ? target.replace(OPTIONAL_TRAILING_PUNCT, '') : target;

  const matchesFullTarget =
    typed.length === target.length &&
    !hasActiveError &&
    target.split('').every((ch, idx) => isCharAcceptedForCompletion(ch, typed[idx] ?? '', mode));

  const matchesTrimmedNormal =
    mode === 'normal' &&
    typed.length === effectiveTarget.length &&
    !hasActiveError &&
    effectiveTarget
      .split('')
      .every((ch, idx) => isCharAcceptedForCompletion(ch, typed[idx] ?? '', mode));

  const isComplete = matchesFullTarget || matchesTrimmedNormal;

  return {
    chars,
    isComplete,
    hasActiveError,
    correctCount,
    wrongCount,
    caseMismatchCount,
    punctuationMismatchCount,
  };
}

export function computeWordBreakdown(
  target: string,
  typed: string,
  mode: DifficultyMode
): { correctWords: number; incorrectWords: number } {
  const cleanTarget =
    mode === 'normal' ? target.replace(OPTIONAL_TRAILING_PUNCT, '') : target;
  const cleanTyped =
    mode === 'normal' ? typed.replace(OPTIONAL_TRAILING_PUNCT, '') : typed;

  const targetWords = cleanTarget.trim().split(/\s+/).filter(Boolean);
  const typedWords = cleanTyped.trim().split(/\s+/).filter(Boolean);

  let correctWords = 0;
  let incorrectWords = 0;

  for (let i = 0; i < targetWords.length; i++) {
    const tw = targetWords[i];
    const uw = typedWords[i] ?? '';
    if (!uw) continue;
    const match =
      mode === 'normal' ? tw.toLowerCase() === uw.toLowerCase() : tw === uw;
    if (match) {
      correctWords++;
    } else {
      incorrectWords++;
    }
  }

  return { correctWords, incorrectWords };
}

export function calculateSpeedConsistency(wordDurationsMs: number[]): number {
  if (wordDurationsMs.length < 2) return 100;
  const clamped = wordDurationsMs.map((d) => Math.max(120, Math.min(d, 6000)));
  const mean = clamped.reduce((a, b) => a + b, 0) / clamped.length;
  if (mean <= 0) return 100;
  const variance =
    clamped.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / clamped.length;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / mean;
  return Math.round(Math.max(20, Math.min(100, (1 - cv * 0.8) * 100)));
}

export function aggregateTypingStats(prompts: TypingPromptMetrics[]): AggregateTypingStats {
  if (prompts.length === 0) {
    return {
      wpm: 0,
      cpm: 0,
      accuracyPct: 100,
      correctWords: 0,
      incorrectWords: 0,
      spellingMistakes: 0,
      grammarPunctuationMistakes: 0,
      backspaces: 0,
      corrections: 0,
      totalTypingTimeSec: 0,
      firstAttemptAccuracyPct: 100,
      consistencyPct: 100,
    };
  }

  let totalTargetChars = 0;
  let totalCorrectChars = 0;
  let correctWords = 0;
  let incorrectWords = 0;
  let spellingMistakes = 0;
  let grammarPunctuationMistakes = 0;
  let backspaces = 0;
  let corrections = 0;
  let firstAttemptMistakes = 0;
  let totalTypingTimeSec = 0;
  const allWordDurations: number[] = [];

  for (const p of prompts) {
    totalTargetChars += p.promptLength;
    totalCorrectChars += p.correctChars;
    correctWords += p.completedWords;
    incorrectWords += p.incorrectWords;
    spellingMistakes += p.spellingMistakes;
    grammarPunctuationMistakes += p.grammarPunctuationMistakes;
    backspaces += p.backspaces;
    corrections += p.corrections;
    firstAttemptMistakes += p.firstAttemptMistakes;
    totalTypingTimeSec += p.elapsedSec;
    allWordDurations.push(...p.wordDurationsMs);
  }

  const effectiveMinutes = Math.max(totalTypingTimeSec / 60, 1 / 60);
  const cpm = Math.round(totalCorrectChars / effectiveMinutes);
  const wpm = Math.round((totalCorrectChars / 5) / effectiveMinutes);

  const totalKeyEvents = Math.max(1, totalCorrectChars + firstAttemptMistakes);
  const accuracyPct = Math.round(
    Math.max(0, Math.min(100, (totalCorrectChars / totalKeyEvents) * 100))
  );

  const firstAttemptBase = Math.max(1, totalTargetChars);
  const firstAttemptAccuracyPct = Math.round(
    Math.max(0, Math.min(100, ((firstAttemptBase - firstAttemptMistakes) / firstAttemptBase) * 100))
  );

  const consistencyPct = calculateSpeedConsistency(allWordDurations);

  return {
    wpm,
    cpm,
    accuracyPct,
    correctWords,
    incorrectWords,
    spellingMistakes,
    grammarPunctuationMistakes,
    backspaces,
    corrections,
    totalTypingTimeSec: Number(totalTypingTimeSec.toFixed(1)),
    firstAttemptAccuracyPct,
    consistencyPct,
  };
}
