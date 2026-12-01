import type {
  AggregateTypingStats,
  DifficultyMode,
  RankBreakdown,
  RankGrade,
  StealthStats,
} from './types';

export interface RankInput {
  victory: boolean;
  difficulty: DifficultyMode;
  recipeTier?: 1 | 2 | 3;
  typing: AggregateTypingStats;
  cookingScore: number; // 0..100
  ingredientMistakes: number;
  platingScore: number; // 0..100
  stealth: StealthStats;
  timeRemainingSec: number;
  totalArrivalSec: number;
}

const RANK_TITLES: Record<RankGrade, string> = {
  'S+': 'Christmas Legend',
  S: 'Master Chef',
  A: 'Expert Chef',
  B: 'Skilled Cook',
  C: 'Apprentice',
  D: 'Kitchen Disaster',
};

export function getGradeFromScore(score: number, victory: boolean): RankGrade {
  if (!victory) return 'D';
  if (score >= 940) return 'S+';
  if (score >= 870) return 'S';
  if (score >= 780) return 'A';
  if (score >= 660) return 'B';
  if (score >= 520) return 'C';
  return 'D';
}

export function getDifficultyMultiplier(
  difficulty: DifficultyMode,
  recipeTier: 1 | 2 | 3 = 1
): number {
  const modeMultiplier = difficulty === 'extra_baked' ? 1.35 : 1.0;
  const tierMultiplier = recipeTier === 3 ? 1.3 : recipeTier === 2 ? 1.15 : 1.0;
  return Number((modeMultiplier * tierMultiplier).toFixed(2));
}

export function calculatePerformanceRank(input: RankInput): RankBreakdown {
  const {
    victory,
    difficulty,
    recipeTier = 1,
    typing,
    cookingScore,
    ingredientMistakes,
    platingScore,
    stealth,
    timeRemainingSec,
    totalArrivalSec,
  } = input;

  // 1. Accuracy & Craft (350 pts max)
  const accNorm = Math.max(0, Math.min(1, typing.accuracyPct / 100));
  const firstAttemptNorm = Math.max(0, Math.min(1, typing.firstAttemptAccuracyPct / 100));
  const errorPenalty = Math.min(
    60,
    typing.spellingMistakes * 4 + typing.grammarPunctuationMistakes * 3
  );
  const typingAccuracyScore = Math.round(
    Math.max(0, accNorm * 230 + firstAttemptNorm * 120 - errorPenalty)
  );

  // 2. Speed & Consistency (200 pts max)
  const targetWpm = difficulty === 'extra_baked' ? 68 : 55;
  const wpmNorm = Math.max(0, Math.min(1, typing.wpm / targetWpm));
  const accuracyGate = Math.pow(accNorm, 1.5);
  const consistencyNorm = Math.max(0, Math.min(1, typing.consistencyPct / 100));
  const speedConsistencyScore = Math.round(
    wpmNorm * accuracyGate * 130 + consistencyNorm * 70
  );

  // 3. Cooking & Ingredient Mastery (200 pts max)
  const ingredientScore = Math.max(0, 100 - ingredientMistakes * 20);
  const cookingMasteryScore = Math.round(
    (Math.max(0, Math.min(100, cookingScore)) / 100) * 140 + (ingredientScore / 100) * 60
  );

  // 4. Plating & Food Quality (150 pts max)
  const platingQualityScore = Math.round(
    (Math.max(0, Math.min(100, platingScore)) / 100) * 150
  );

  // 5. Stealth & Time Margin (100 pts max)
  const timeRatio =
    totalArrivalSec > 0 ? Math.max(0, Math.min(1, timeRemainingSec / totalArrivalSec)) : 0;
  const stealthTimeScore = Math.round(
    (Math.max(0, Math.min(100, stealth.stealthScore)) / 100) * 60 + timeRatio * 40
  );

  const rawBase =
    typingAccuracyScore +
    speedConsistencyScore +
    cookingMasteryScore +
    platingQualityScore +
    stealthTimeScore;

  const baseScore = victory ? Math.min(1000, Math.max(0, rawBase)) : Math.min(480, rawBase);

  // Higher difficulty (Extra Baked + higher Recipe Tier) yields a higher final score
  const difficultyMultiplier = getDifficultyMultiplier(difficulty, recipeTier);
  const extraBakedBonus = victory && difficulty === 'extra_baked' ? 100 : 0;

  const totalScore = Math.round(baseScore * difficultyMultiplier + extraBakedBonus);

  const foodQualityPct = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        ingredientScore * 0.2 +
          typing.accuracyPct * 0.25 +
          cookingScore * 0.35 +
          platingScore * 0.2
      )
    )
  );

  const grade = getGradeFromScore(baseScore, victory);

  return {
    totalScore,
    baseScore,
    difficultyMultiplier,
    recipeTier,
    grade,
    title: RANK_TITLES[grade],
    foodQualityPct,
    components: {
      typingAccuracyScore,
      speedConsistencyScore,
      cookingMasteryScore,
      platingQualityScore,
      stealthTimeScore,
      extraBakedBonus,
    },
  };
}
