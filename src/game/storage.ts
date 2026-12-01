import type { DifficultyMode, GameSettings, PersistedProfile, RunRecord } from './types';

const STORAGE_KEY = 'santas_secret_kitchen_profile_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.75,
  musicVolume: 0.55,
  sfxVolume: 0.85,
  muted: false,
  typingSounds: true,
  reducedMotion: false,
};

export function createDefaultProfile(): PersistedProfile {
  return {
    lastPlayerName: '',
    runs: [],
    achievements: {
      extraBakedChampion: false,
      perfectChef: false,
      ghostBaker: false,
      allRecipesCleared: [],
    },
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadProfile(): PersistedProfile {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultProfile();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<PersistedProfile>;
    return {
      lastPlayerName: typeof parsed.lastPlayerName === 'string' ? parsed.lastPlayerName : '',
      runs: Array.isArray(parsed.runs) ? parsed.runs : [],
      achievements: {
        extraBakedChampion: Boolean(parsed.achievements?.extraBakedChampion),
        perfectChef: Boolean(parsed.achievements?.perfectChef),
        ghostBaker: Boolean(parsed.achievements?.ghostBaker),
        allRecipesCleared: Array.isArray(parsed.achievements?.allRecipesCleared)
          ? parsed.achievements.allRecipesCleared
          : [],
      },
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: PersistedProfile): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function recordRunToProfile(
  profile: PersistedProfile,
  run: RunRecord
): PersistedProfile {
  const runs = [run, ...profile.runs].slice(0, 100);
  const clearedSet = new Set(profile.achievements.allRecipesCleared);
  if (run.victory) {
    clearedSet.add(run.recipeId);
  }

  const next: PersistedProfile = {
    ...profile,
    runs,
    achievements: {
      extraBakedChampion:
        profile.achievements.extraBakedChampion ||
        (run.victory && run.difficulty === 'extra_baked'),
      perfectChef:
        profile.achievements.perfectChef ||
        (run.victory && (run.rank.grade === 'S+' || run.rank.grade === 'S')),
      ghostBaker:
        profile.achievements.ghostBaker ||
        (run.victory && run.stealth.successfulDodges >= 2),
      allRecipesCleared: Array.from(clearedSet),
    },
  };

  saveProfile(next);
  return next;
}

export function updateRunPlayerName(
  profile: PersistedProfile,
  runId: string,
  rawName: string
): PersistedProfile {
  const trimmed = rawName.trim().slice(0, 32);
  const cleanName = trimmed || 'Anonymous Chef';
  const runs = profile.runs.map((r) =>
    r.id === runId ? { ...r, playerName: cleanName } : r
  );
  const next: PersistedProfile = {
    ...profile,
    lastPlayerName: trimmed || profile.lastPlayerName || '',
    runs,
  };
  saveProfile(next);
  return next;
}

export interface AggregateCareerStats {
  totalRuns: number;
  victories: number;
  highestWpm: number;
  highestCpm: number;
  bestAccuracy: number;
  fastestTimeSec: number | null;
  fewestCorrections: number | null;
  fewestSpellingMistakes: number | null;
  bestGrammarAccuracy: number;
  highestCookingScore: number;
  highestPlatingScore: number;
  bestOverallScore: number;
  averageScore: number;
  averageWpm: number;
  averageAccuracy: number;
  lastScoreDelta: number | null;
  normalBestScore: number;
  extraBakedBestScore: number;
}

export function computeCareerStats(
  runs: RunRecord[],
  modeFilter: DifficultyMode | 'all' = 'all'
): AggregateCareerStats {
  const filtered =
    modeFilter === 'all' ? runs : runs.filter((r) => r.difficulty === modeFilter);
  const victoriesList = filtered.filter((r) => r.victory);

  const normalWins = runs.filter((r) => r.victory && r.difficulty === 'normal');
  const extraWins = runs.filter((r) => r.victory && r.difficulty === 'extra_baked');

  if (filtered.length === 0) {
    return {
      totalRuns: 0,
      victories: 0,
      highestWpm: 0,
      highestCpm: 0,
      bestAccuracy: 0,
      fastestTimeSec: null,
      fewestCorrections: null,
      fewestSpellingMistakes: null,
      bestGrammarAccuracy: 0,
      highestCookingScore: 0,
      highestPlatingScore: 0,
      bestOverallScore: 0,
      averageScore: 0,
      averageWpm: 0,
      averageAccuracy: 0,
      lastScoreDelta: null,
      normalBestScore: normalWins.length
        ? Math.max(...normalWins.map((r) => r.rank.totalScore))
        : 0,
      extraBakedBestScore: extraWins.length
        ? Math.max(...extraWins.map((r) => r.rank.totalScore))
        : 0,
    };
  }

  const highestWpm = Math.max(...filtered.map((r) => r.typing.wpm));
  const highestCpm = Math.max(...filtered.map((r) => r.typing.cpm));
  const bestAccuracy = Math.max(...filtered.map((r) => r.typing.accuracyPct));
  const fastestTimeSec =
    victoriesList.length > 0
      ? Math.min(...victoriesList.map((r) => r.completionTimeSec))
      : null;
  const fewestCorrections =
    victoriesList.length > 0
      ? Math.min(...victoriesList.map((r) => r.typing.corrections))
      : null;
  const fewestSpellingMistakes =
    victoriesList.length > 0
      ? Math.min(...victoriesList.map((r) => r.typing.spellingMistakes))
      : null;

  const grammarAccuracies = filtered.map((r) => {
    const totalWords = Math.max(1, r.typing.correctWords + r.typing.incorrectWords);
    return Math.round(
      Math.max(
        0,
        Math.min(100, ((totalWords - r.typing.grammarPunctuationMistakes) / totalWords) * 100)
      )
    );
  });

  const bestGrammarAccuracy = Math.max(...grammarAccuracies);
  const highestCookingScore = Math.max(...filtered.map((r) => r.cookingScore));
  const highestPlatingScore = Math.max(...filtered.map((r) => r.platingScore));
  const bestOverallScore = Math.max(...filtered.map((r) => r.rank.totalScore));

  const averageScore = Math.round(
    filtered.reduce((a, r) => a + r.rank.totalScore, 0) / filtered.length
  );
  const averageWpm = Math.round(
    filtered.reduce((a, r) => a + r.typing.wpm, 0) / filtered.length
  );
  const averageAccuracy = Math.round(
    filtered.reduce((a, r) => a + r.typing.accuracyPct, 0) / filtered.length
  );

  const lastScoreDelta =
    filtered.length >= 2
      ? filtered[0].rank.totalScore - filtered[1].rank.totalScore
      : null;

  return {
    totalRuns: filtered.length,
    victories: victoriesList.length,
    highestWpm,
    highestCpm,
    bestAccuracy,
    fastestTimeSec,
    fewestCorrections,
    fewestSpellingMistakes,
    bestGrammarAccuracy,
    highestCookingScore,
    highestPlatingScore,
    bestOverallScore,
    averageScore,
    averageWpm,
    averageAccuracy,
    lastScoreDelta,
    normalBestScore: normalWins.length
      ? Math.max(...normalWins.map((r) => r.rank.totalScore))
      : 0,
    extraBakedBestScore: extraWins.length
      ? Math.max(...extraWins.map((r) => r.rank.totalScore))
      : 0,
  };
}
