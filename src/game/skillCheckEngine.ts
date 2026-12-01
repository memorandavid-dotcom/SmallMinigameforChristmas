import type {
  DifficultyMode,
  SkillCheckActivity,
  SkillCheckGrade,
  SkillCheckOutcome,
} from './types';

export interface SkillCheckZone {
  startDeg: number; // 0..360
  goodWidthDeg: number;
  greatWidthDeg: number;
  perfectWidthDeg: number;
  needleSpeedDegPerSec: number;
  direction: 1 | -1;
}

const COMPLICATIONS: Record<SkillCheckActivity, string[]> = {
  stirring: ['Batter splashed onto the stove! (-4s)', 'Sauce clumped slightly! (-4s)'],
  frying: ['Grease popped on the griddle! (-5s)', 'Edges singed slightly! (-5s)'],
  baking: ['Oven draft dropped heat! (-5s)', 'Crust browned too fast! (-5s)'],
  flipping: ['Pancake folded mid-air! (-5s)', 'Spatula slipped on the pan! (-5s)'],
  whisking: ['Cream splattered the counter! (-4s)', 'Whisk tangled on the bowl! (-4s)'],
};

export function createSkillCheckZone(
  activity: SkillCheckActivity,
  difficulty: DifficultyMode,
  checkIndex: number,
  seed = Math.random()
): SkillCheckZone {
  const isHard = difficulty === 'extra_baked';

  // Activity-specific baseline width & speed
  let baseGood = 54;
  let baseSpeed = 165;

  switch (activity) {
    case 'stirring':
      baseGood = 58;
      baseSpeed = 155;
      break;
    case 'frying':
      baseGood = 50;
      baseSpeed = 180;
      break;
    case 'baking':
      baseGood = 46;
      baseSpeed = 175;
      break;
    case 'flipping':
      baseGood = 40;
      baseSpeed = 205;
      break;
    case 'whisking':
      baseGood = 52;
      baseSpeed = 190 + checkIndex * 12;
      break;
  }

  const goodWidthDeg = isHard ? Math.max(24, Math.round(baseGood * 0.64)) : baseGood;
  const greatWidthDeg = Math.round(goodWidthDeg * 0.56);
  const perfectWidthDeg = Math.max(8, Math.round(goodWidthDeg * 0.28));

  const speedMultiplier = isHard ? 1.32 : 1.0;
  const progressiveBoost = checkIndex * (isHard ? 16 : 9);
  const needleSpeedDegPerSec = Math.round((baseSpeed + progressiveBoost) * speedMultiplier);

  // Place zone cleanly away from 0 deg start so player has time to react
  const safeMin = 95;
  const safeMax = 305 - goodWidthDeg;
  const startDeg = Math.round(safeMin + seed * Math.max(20, safeMax - safeMin));

  const direction: 1 | -1 =
    isHard && checkIndex % 2 === 1 ? -1 : 1;

  return {
    startDeg,
    goodWidthDeg,
    greatWidthDeg,
    perfectWidthDeg,
    needleSpeedDegPerSec,
    direction,
  };
}

export function normalizeDeg(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function evaluateSkillCheckHit(
  needleDeg: number,
  zone: SkillCheckZone,
  activity: SkillCheckActivity,
  difficulty: DifficultyMode
): SkillCheckOutcome {
  const angle = normalizeDeg(needleDeg);
  const zoneCenter = zone.startDeg + zone.goodWidthDeg / 2;

  // Shortest angular distance from zone center
  let diff = Math.abs(angle - zoneCenter);
  if (diff > 180) diff = 360 - diff;

  const halfPerfect = zone.perfectWidthDeg / 2;
  const halfGreat = zone.greatWidthDeg / 2;
  const halfGood = zone.goodWidthDeg / 2;

  let grade: SkillCheckGrade;
  if (diff <= halfPerfect) {
    grade = 'perfect';
  } else if (diff <= halfGreat) {
    grade = 'great';
  } else if (diff <= halfGood) {
    grade = 'good';
  } else if (diff <= halfGood + 24) {
    grade = 'miss';
  } else {
    grade = 'critical';
  }

  const penaltyScale = difficulty === 'extra_baked' ? 1.4 : 1.0;

  switch (grade) {
    case 'perfect':
      return { grade, points: 100, timeDeltaSec: 1.5, complication: null };
    case 'great':
      return { grade, points: 85, timeDeltaSec: 0, complication: null };
    case 'good':
      return { grade, points: 68, timeDeltaSec: 0, complication: null };
    case 'miss':
      return {
        grade,
        points: 25,
        timeDeltaSec: -Math.round(3 * penaltyScale),
        complication: null,
      };
    case 'critical': {
      const pool = COMPLICATIONS[activity];
      const complication = pool[Math.floor(Math.abs(angle)) % pool.length];
      return {
        grade,
        points: 0,
        timeDeltaSec: -Math.round(5 * penaltyScale),
        complication,
      };
    }
  }
}

export function computeSkillCheckAverage(outcomes: SkillCheckOutcome[]): number {
  if (outcomes.length === 0) return 100;
  const sum = outcomes.reduce((acc, o) => acc + o.points, 0);
  return Math.round(sum / outcomes.length);
}
