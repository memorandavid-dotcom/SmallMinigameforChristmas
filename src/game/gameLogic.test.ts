import test from 'node:test';
import assert from 'node:assert/strict';

import { RECIPES } from './recipes';
import {
  aggregateTypingStats,
  calculateSpeedConsistency,
  computeWordBreakdown,
  createEmptyPromptMetrics,
  evaluateTypingBuffer,
} from './typingEngine';
import {
  computeSkillCheckAverage,
  createSkillCheckZone,
  evaluateSkillCheckHit,
} from './skillCheckEngine';
import {
  computeStealthStats,
  createInitialStealthState,
  getSantaProximityPct,
  HIDING_SPOTS,
  stepStealthSimulation,
  toggleHideState,
} from './stealthEngine';
import { calculatePerformanceRank, getGradeFromScore } from './rankingEngine';
import {
  computeCareerStats,
  createDefaultProfile,
  recordRunToProfile,
  updateRunPlayerName,
} from './storage';

test('recipe database contains at least 5 complete Christmas recipes', () => {
  assert.ok(RECIPES.length >= 5);
  for (const recipe of RECIPES) {
    assert.ok(recipe.name.length > 0);
    assert.ok(recipe.ingredients.length >= 4);
    for (const ing of recipe.ingredients) {
      assert.ok(ing.shortKeyword.length >= 2);
    }
    assert.ok(recipe.distractors.length >= 3);
    assert.ok(recipe.mixingSteps.normal.length >= 2);
    assert.ok(recipe.cookingSteps.length >= 2);
    assert.ok(recipe.platingSteps.length >= 2);
  }
});

test('typing engine tracks exact, case mismatch, punctuation error, and 12 metrics', () => {
  const target = 'Mix the flour, sugar!';
  const partialWrong = 'mix the flovr.';
  const evalWrong = evaluateTypingBuffer(target, partialWrong, 'extra_baked');
  assert.equal(evalWrong.isComplete, false);
  assert.equal(evalWrong.hasActiveError, true);
  assert.ok(evalWrong.caseMismatchCount >= 1);
  assert.ok(evalWrong.punctuationMismatchCount >= 1);
  assert.ok(evalWrong.wrongCount >= 2);

  // Normal mode allows case tolerance and optional trailing punctuation
  const evalNormalCase = evaluateTypingBuffer('Melt butter.', 'melt butter', 'normal');
  assert.equal(evalNormalCase.isComplete, true);
  assert.equal(evalNormalCase.caseMismatchCount, 1);

  const evalExtraCase = evaluateTypingBuffer('Melt butter.', 'melt butter', 'extra_baked');
  assert.equal(evalExtraCase.isComplete, false);

  const words = computeWordBreakdown('Mix the flour.', 'Mix teh flour.', 'extra_baked');
  assert.equal(words.correctWords, 2);
  assert.equal(words.incorrectWords, 1);

  const consistencyHigh = calculateSpeedConsistency([400, 410, 395, 405]);
  const consistencyLow = calculateSpeedConsistency([200, 1200, 220, 1500]);
  assert.ok(consistencyHigh > consistencyLow);

  const m1 = createEmptyPromptMetrics(20);
  m1.correctChars = 20;
  m1.elapsedSec = 4;
  m1.completedWords = 4;
  m1.firstAttemptMistakes = 0;
  m1.wordDurationsMs = [800, 820, 790, 810];
  const agg = aggregateTypingStats([m1]);
  assert.equal(agg.wpm, 60);
  assert.equal(agg.cpm, 300);
  assert.equal(agg.accuracyPct, 100);
  assert.equal(agg.firstAttemptAccuracyPct, 100);
});

test('skill check engine differentiates perfect/great/good/miss/critical and Extra Baked width', () => {
  const normalZone = createSkillCheckZone('baking', 'normal', 0, 0.5);
  const hardZone = createSkillCheckZone('baking', 'extra_baked', 0, 0.5);
  assert.ok(hardZone.goodWidthDeg < normalZone.goodWidthDeg);
  assert.ok(hardZone.needleSpeedDegPerSec > normalZone.needleSpeedDegPerSec);

  const center = normalZone.startDeg + normalZone.goodWidthDeg / 2;
  const perfect = evaluateSkillCheckHit(center, normalZone, 'baking', 'normal');
  assert.equal(perfect.grade, 'perfect');
  assert.equal(perfect.points, 100);

  const critical = evaluateSkillCheckHit(center + 160, normalZone, 'baking', 'normal');
  assert.equal(critical.grade, 'critical');
  assert.ok(critical.complication !== null);
  assert.ok(critical.timeDeltaSec < 0);

  assert.equal(computeSkillCheckAverage([perfect, critical]), 50);
});

test('stealth engine transitions cleanly through WARNING -> DOOR_CHECK and enforces hiding', () => {
  assert.equal(HIDING_SPOTS.length, 4);
  let state = createInitialStealthState(120, 'normal');
  assert.equal(state.santaAlert, 'DISTANT');

  // Step forward until DOOR_CHECK without hiding => CAUGHT
  let caughtState = state;
  for (let i = 0; i < 600; i++) {
    caughtState = stepStealthSimulation(caughtState, 0.1, 'normal');
    if (caughtState.santaAlert === 'CAUGHT') break;
  }
  assert.equal(caughtState.santaAlert, 'CAUGHT');
  assert.equal(caughtState.caughtReason, 'caught');

  // Now hide when WARNING fires => survives DOOR_CHECK and increments successfulDodges
  let safeState = createInitialStealthState(120, 'normal');
  for (let i = 0; i < 600; i++) {
    safeState = stepStealthSimulation(safeState, 0.1, 'normal');
    if (safeState.santaAlert === 'WARNING' && !safeState.isHidden) {
      safeState = toggleHideState(safeState, 'pantry');
    }
    if (safeState.successfulDodges >= 1) {
      break;
    }
  }
  assert.equal(safeState.successfulDodges, 1);
  assert.equal(safeState.santaAlert, 'DISTANT');
  assert.ok(getSantaProximityPct(safeState) >= 0);

  const stealthStats = computeStealthStats(safeState);
  assert.equal(stealthStats.timesHidden, 1);
  assert.ok(stealthStats.stealthScore > 50);
});

test('ranking engine rewards accuracy over sloppy speed and unlocks grades cleanly', () => {
  const accurateRun = calculatePerformanceRank({
    victory: true,
    difficulty: 'normal',
    typing: {
      wpm: 58,
      cpm: 290,
      accuracyPct: 98,
      correctWords: 45,
      incorrectWords: 0,
      spellingMistakes: 0,
      grammarPunctuationMistakes: 0,
      backspaces: 1,
      corrections: 1,
      totalTypingTimeSec: 46,
      firstAttemptAccuracyPct: 97,
      consistencyPct: 94,
    },
    cookingScore: 95,
    ingredientMistakes: 0,
    platingScore: 98,
    stealth: {
      timesHidden: 2,
      successfulDodges: 2,
      closeCalls: 1,
      timeSpentHidingSec: 8,
      stealthScore: 92,
    },
    timeRemainingSec: 70,
    totalArrivalSec: 195,
  });

  const sloppyFastRun = calculatePerformanceRank({
    victory: true,
    difficulty: 'normal',
    typing: {
      wpm: 92,
      cpm: 460,
      accuracyPct: 68,
      correctWords: 32,
      incorrectWords: 13,
      spellingMistakes: 10,
      grammarPunctuationMistakes: 6,
      backspaces: 24,
      corrections: 18,
      totalTypingTimeSec: 30,
      firstAttemptAccuracyPct: 60,
      consistencyPct: 65,
    },
    cookingScore: 85,
    ingredientMistakes: 1,
    platingScore: 85,
    stealth: {
      timesHidden: 1,
      successfulDodges: 1,
      closeCalls: 0,
      timeSpentHidingSec: 5,
      stealthScore: 60,
    },
    timeRemainingSec: 70,
    totalArrivalSec: 195,
  });

  assert.ok(
    accurateRun.totalScore > sloppyFastRun.totalScore,
    `Expected accurate score (${accurateRun.totalScore}) > sloppy fast score (${sloppyFastRun.totalScore})`
  );
  assert.equal(getGradeFromScore(950, true), 'S+');
  assert.equal(getGradeFromScore(950, false), 'D');
});

test('storage profile records runs, unlocks Extra Baked achievement, and aggregates career stats', () => {
  let profile = createDefaultProfile();
  const sampleRank = calculatePerformanceRank({
    victory: true,
    difficulty: 'extra_baked',
    typing: {
      wpm: 65,
      cpm: 325,
      accuracyPct: 96,
      correctWords: 50,
      incorrectWords: 1,
      spellingMistakes: 1,
      grammarPunctuationMistakes: 0,
      backspaces: 2,
      corrections: 1,
      totalTypingTimeSec: 46,
      firstAttemptAccuracyPct: 94,
      consistencyPct: 90,
    },
    cookingScore: 92,
    ingredientMistakes: 0,
    platingScore: 95,
    stealth: {
      timesHidden: 2,
      successfulDodges: 2,
      closeCalls: 0,
      timeSpentHidingSec: 7,
      stealthScore: 85,
    },
    timeRemainingSec: 45,
    totalArrivalSec: 135,
  });

  profile = recordRunToProfile(profile, {
    id: 'run-1',
    timestamp: Date.now(),
    recipeId: 'ultimate-christmas-cookies',
    recipeName: "Santa's Ultimate Christmas Cookies",
    difficulty: 'extra_baked',
    victory: true,
    completionTimeSec: 90,
    timeRemainingSec: 45,
    typing: {
      wpm: 65,
      cpm: 325,
      accuracyPct: 96,
      correctWords: 50,
      incorrectWords: 1,
      spellingMistakes: 1,
      grammarPunctuationMistakes: 0,
      backspaces: 2,
      corrections: 1,
      totalTypingTimeSec: 46,
      firstAttemptAccuracyPct: 94,
      consistencyPct: 90,
    },
    cookingScore: 92,
    skillCheckBreakdown: { perfect: 4, great: 2, good: 1, miss: 0, critical: 0 },
    ingredientMistakes: 0,
    platingScore: 95,
    stealth: {
      timesHidden: 2,
      successfulDodges: 2,
      closeCalls: 0,
      timeSpentHidingSec: 7,
      stealthScore: 85,
    },
    rank: sampleRank,
  });

  assert.equal(profile.achievements.extraBakedChampion, true);
  assert.equal(profile.achievements.ghostBaker, true);
  assert.equal(profile.runs.length, 1);

  const stats = computeCareerStats(profile.runs, 'extra_baked');
  assert.equal(stats.victories, 1);
  assert.equal(stats.highestWpm, 65);
  assert.equal(stats.extraBakedBestScore, sampleRank.totalScore);

  profile = updateRunPlayerName(profile, 'run-1', '  Chef Claus  ');
  assert.equal(profile.runs[0].playerName, 'Chef Claus');
  assert.equal(profile.lastPlayerName, 'Chef Claus');
});

test('higher difficulty mode and higher recipe tier yield higher final scores', () => {
  const baseInput = {
    victory: true,
    typing: {
      wpm: 60,
      cpm: 300,
      accuracyPct: 96,
      correctWords: 45,
      incorrectWords: 1,
      spellingMistakes: 1,
      grammarPunctuationMistakes: 0,
      backspaces: 2,
      corrections: 1,
      totalTypingTimeSec: 45,
      firstAttemptAccuracyPct: 95,
      consistencyPct: 92,
    },
    cookingScore: 90,
    ingredientMistakes: 0,
    platingScore: 95,
    stealth: {
      timesHidden: 1,
      successfulDodges: 1,
      closeCalls: 0,
      timeSpentHidingSec: 4,
      stealthScore: 88,
    },
    timeRemainingSec: 70,
    totalArrivalSec: 200,
  };

  const normalTier1 = calculatePerformanceRank({ ...baseInput, difficulty: 'normal', recipeTier: 1 });
  const normalTier2 = calculatePerformanceRank({ ...baseInput, difficulty: 'normal', recipeTier: 2 });
  const normalTier3 = calculatePerformanceRank({ ...baseInput, difficulty: 'normal', recipeTier: 3 });
  const extraTier1 = calculatePerformanceRank({ ...baseInput, difficulty: 'extra_baked', recipeTier: 1 });
  const extraTier3 = calculatePerformanceRank({ ...baseInput, difficulty: 'extra_baked', recipeTier: 3 });

  assert.ok(normalTier2.totalScore > normalTier1.totalScore);
  assert.ok(normalTier3.totalScore > normalTier2.totalScore);
  assert.ok(extraTier1.totalScore > normalTier1.totalScore);
  assert.ok(extraTier3.totalScore > extraTier1.totalScore);
  assert.ok(extraTier3.totalScore > normalTier3.totalScore);
});
