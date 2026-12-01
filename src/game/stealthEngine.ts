import type {
  DifficultyMode,
  HidingSpot,
  SantaAlertState,
  StealthStats,
} from './types';

export const HIDING_SPOTS: HidingSpot[] = [
  {
    id: 'counter',
    label: 'Behind Kitchen Counter',
    shortcut: '1',
    description: 'Duck low behind the oak prep island out of doorway sightlines.',
  },
  {
    id: 'pantry',
    label: 'Inside Pantry',
    shortcut: '2',
    description: 'Slip behind the cedar pantry shelves among flour sacks.',
  },
  {
    id: 'fridge',
    label: 'Behind Refrigerator',
    shortcut: '3',
    description: 'Press into the frosted nook beside the North Pole icebox.',
  },
  {
    id: 'cabinet',
    label: 'Inside Storage Cabinet',
    shortcut: '4',
    description: 'Tuck inside the copper-pot cabinet and latch the door shut.',
  },
];

export interface StealthSimulationState {
  totalArrivalSec: number;
  timeRemainingSec: number;
  santaAlert: SantaAlertState;
  isHidden: boolean;
  activeSpotId: HidingSpot['id'] | null;
  hideStaminaSec: number; // max continuous hide duration
  maxHideStaminaSec: number;
  nextEncounterInSec: number;
  alertPhaseTimerSec: number;
  timesHidden: number;
  successfulDodges: number;
  closeCalls: number;
  timeSpentHidingSec: number;
  caughtReason: 'caught' | 'timeout' | null;
}

export function createInitialStealthState(
  arrivalSec: number,
  difficulty: DifficultyMode
): StealthSimulationState {
  const firstEncounter = difficulty === 'extra_baked' ? 24 : 36;
  const maxHideStamina = difficulty === 'extra_baked' ? 8 : 11;
  return {
    totalArrivalSec: arrivalSec,
    timeRemainingSec: arrivalSec,
    santaAlert: 'DISTANT',
    isHidden: false,
    activeSpotId: null,
    hideStaminaSec: maxHideStamina,
    maxHideStaminaSec: maxHideStamina,
    nextEncounterInSec: firstEncounter,
    alertPhaseTimerSec: 0,
    timesHidden: 0,
    successfulDodges: 0,
    closeCalls: 0,
    timeSpentHidingSec: 0,
    caughtReason: null,
  };
}

export function getSantaProximityPct(state: StealthSimulationState): number {
  if (state.totalArrivalSec <= 0) return 100;
  const elapsedPct =
    ((state.totalArrivalSec - state.timeRemainingSec) / state.totalArrivalSec) * 100;
  let boost = 0;
  if (state.santaAlert === 'APPROACHING') boost = 12;
  if (state.santaAlert === 'WARNING') boost = 24;
  if (state.santaAlert === 'DOOR_CHECK') boost = 35;
  if (state.santaAlert === 'CAUGHT') return 100;
  return Math.round(Math.max(0, Math.min(99, elapsedPct * 0.72 + boost)));
}

export function toggleHideState(
  state: StealthSimulationState,
  spotId: HidingSpot['id']
): StealthSimulationState {
  if (state.santaAlert === 'CAUGHT') return state;
  if (state.isHidden) {
    // Unhide
    return {
      ...state,
      isHidden: false,
      activeSpotId: null,
    };
  }
  if (state.hideStaminaSec <= 0.8) {
    // Too cramped to immediately re-enter without recovering a breath
    return state;
  }
  const isCloseCall = state.santaAlert === 'WARNING' && state.alertPhaseTimerSec <= 1.2;
  return {
    ...state,
    isHidden: true,
    activeSpotId: spotId,
    timesHidden: state.timesHidden + 1,
    closeCalls: state.closeCalls + (isCloseCall ? 1 : 0),
  };
}

export function stepStealthSimulation(
  state: StealthSimulationState,
  dtSec: number,
  difficulty: DifficultyMode
): StealthSimulationState {
  if (state.santaAlert === 'CAUGHT') return state;

  const clampedDt = Math.min(Math.max(dtSec, 0), 0.1);
  // Hiding consumes time slightly faster (1.15x) so player cannot hide indefinitely
  const timeDrainMultiplier = state.isHidden ? 1.15 : 1.0;
  const nextRemaining = Math.max(0, state.timeRemainingSec - clampedDt * timeDrainMultiplier);

  let nextHideStamina = state.hideStaminaSec;
  let nextIsHidden = state.isHidden;
  let nextSpot = state.activeSpotId;
  let nextTimeSpentHiding = state.timeSpentHidingSec;

  if (nextIsHidden) {
    nextTimeSpentHiding += clampedDt;
    nextHideStamina = Math.max(0, nextHideStamina - clampedDt);
    if (nextHideStamina <= 0) {
      // Forced out of cramped hiding spot
      nextIsHidden = false;
      nextSpot = null;
    }
  } else {
    nextHideStamina = Math.min(state.maxHideStaminaSec, nextHideStamina + clampedDt * 1.4);
  }

  if (nextRemaining <= 0) {
    return {
      ...state,
      timeRemainingSec: 0,
      isHidden: nextIsHidden,
      activeSpotId: nextSpot,
      hideStaminaSec: nextHideStamina,
      timeSpentHidingSec: nextTimeSpentHiding,
      santaAlert: 'CAUGHT',
      caughtReason: 'timeout',
    };
  }

  let santaAlert = state.santaAlert;
  let nextEncounter = state.nextEncounterInSec;
  let phaseTimer = state.alertPhaseTimerSec;
  let dodges = state.successfulDodges;

  const warningDuration = difficulty === 'extra_baked' ? 3.5 : 4.8;
  const doorCheckDuration = difficulty === 'extra_baked' ? 3.8 : 3.2;
  const approachingDuration = difficulty === 'extra_baked' ? 4.0 : 5.0;
  const encounterCooldown = difficulty === 'extra_baked' ? 23 : 34;

  if (santaAlert === 'DISTANT') {
    nextEncounter -= clampedDt;
    if (nextEncounter <= approachingDuration) {
      santaAlert = 'APPROACHING';
      phaseTimer = approachingDuration;
    }
  } else if (santaAlert === 'APPROACHING') {
    phaseTimer -= clampedDt;
    if (phaseTimer <= 0) {
      santaAlert = 'WARNING';
      phaseTimer = warningDuration;
    }
  } else if (santaAlert === 'WARNING') {
    phaseTimer -= clampedDt;
    if (phaseTimer <= 0) {
      santaAlert = 'DOOR_CHECK';
      phaseTimer = doorCheckDuration;
    }
  } else if (santaAlert === 'DOOR_CHECK') {
    // Player MUST be hidden during Santa's kitchen peek!
    if (!nextIsHidden) {
      return {
        ...state,
        timeRemainingSec: nextRemaining,
        isHidden: false,
        activeSpotId: null,
        hideStaminaSec: nextHideStamina,
        timeSpentHidingSec: nextTimeSpentHiding,
        santaAlert: 'CAUGHT',
        caughtReason: 'caught',
      };
    }
    phaseTimer -= clampedDt;
    if (phaseTimer <= 0) {
      santaAlert = 'DISTANT';
      nextEncounter = encounterCooldown;
      phaseTimer = 0;
      dodges += 1;
    }
  }

  return {
    ...state,
    timeRemainingSec: nextRemaining,
    santaAlert,
    isHidden: nextIsHidden,
    activeSpotId: nextSpot,
    hideStaminaSec: nextHideStamina,
    nextEncounterInSec: nextEncounter,
    alertPhaseTimerSec: phaseTimer,
    successfulDodges: dodges,
    timeSpentHidingSec: nextTimeSpentHiding,
  };
}

export function computeStealthStats(state: StealthSimulationState): StealthStats {
  const dodgeScore = Math.min(60, state.successfulDodges * 20);
  const baseSurvival = state.caughtReason === null ? 40 : 10;
  const closeCallBonus = Math.min(15, state.closeCalls * 5);
  const efficiencyPenalty = Math.min(25, Math.floor(state.timeSpentHidingSec / 5) * 3);
  const stealthScore = Math.round(
    Math.max(0, Math.min(100, baseSurvival + dodgeScore + closeCallBonus - efficiencyPenalty))
  );

  return {
    timesHidden: state.timesHidden,
    successfulDodges: state.successfulDodges,
    closeCalls: state.closeCalls,
    timeSpentHidingSec: Number(state.timeSpentHidingSec.toFixed(1)),
    stealthScore,
  };
}
