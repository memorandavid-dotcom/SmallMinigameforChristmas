export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type DifficultyMode = 'normal' | 'extra_baked';

export type CookingPhase =
  | 'RECIPE_DISCOVERY'
  | 'INGREDIENT_COLLECTION'
  | 'INGREDIENT_PREPARATION'
  | 'MIXING'
  | 'COOKING_SKILL_CHECK'
  | 'PLATING'
  | 'SERVING';

export const PHASE_ORDER: CookingPhase[] = [
  'RECIPE_DISCOVERY',
  'INGREDIENT_COLLECTION',
  'INGREDIENT_PREPARATION',
  'MIXING',
  'COOKING_SKILL_CHECK',
  'PLATING',
  'SERVING',
];

export const PHASE_LABELS: Record<CookingPhase, string> = {
  RECIPE_DISCOVERY: 'Recipe Discovery',
  INGREDIENT_COLLECTION: 'Ingredient Collection',
  INGREDIENT_PREPARATION: 'Ingredient Preparation',
  MIXING: 'Mixing & Combining',
  COOKING_SKILL_CHECK: 'Cooking Skill Checks',
  PLATING: 'Plating & Presentation',
  SERVING: 'Final Serving',
};

export type IngredientCategory =
  | 'Baking Dry'
  | 'Dairy & Fats'
  | 'Produce'
  | 'Spices & Sweeteners'
  | 'Proteins & Savory'
  | 'Toppings & Garnish';

export interface IngredientItem {
  id: string;
  name: string;
  shortKeyword: string;
  category: IngredientCategory;
  quantity: string;
  prepType: string;
  prepInstruction: string;
  extraBakedPrepInstruction?: string;
}

export interface DistractorIngredient {
  id: string;
  name: string;
  category: IngredientCategory;
  quantity: string;
  prepType: string;
}

export type SkillCheckActivity =
  | 'stirring'
  | 'frying'
  | 'baking'
  | 'flipping'
  | 'whisking';

export interface CookingStep {
  id: string;
  activity: SkillCheckActivity;
  title: string;
  instruction: string;
  requiredChecks: number;
  extraBakedChecks: number;
}

export interface PlatingStep {
  id: string;
  layerLabel: string;
  instruction: string;
  extraBakedInstruction: string;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  difficultyTier: 1 | 2 | 3;
  imagePath: string;
  estimatedTimeSec: {
    normal: number;
    extra_baked: number;
  };
  santaArrivalSec: {
    normal: number;
    extra_baked: number;
  };
  normalPrepCount?: number;
  discoveryPrompt: {
    normal: string;
    extra_baked: string;
  };
  ingredients: IngredientItem[];
  distractors: DistractorIngredient[];
  mixingSteps: {
    normal: string[];
    extra_baked: string[];
  };
  cookingSteps: CookingStep[];
  platingSteps: PlatingStep[];
  servingPrompt: {
    normal: string;
    extra_baked: string;
  };
}

export type CharEvalStatus = 'correct' | 'case_mismatch' | 'punctuation_mismatch' | 'wrong' | 'pending';

export interface TypingCharState {
  targetChar: string;
  typedChar: string | null;
  status: CharEvalStatus;
}

export interface TypingPromptMetrics {
  promptLength: number;
  correctChars: number;
  wrongChars: number;
  caseMismatches: number;
  punctuationMismatches: number;
  spellingMistakes: number;
  grammarPunctuationMistakes: number;
  backspaces: number;
  corrections: number;
  firstAttemptMistakes: number;
  elapsedSec: number;
  completedWords: number;
  incorrectWords: number;
  wordDurationsMs: number[];
}

export interface AggregateTypingStats {
  wpm: number;
  cpm: number;
  accuracyPct: number;
  correctWords: number;
  incorrectWords: number;
  spellingMistakes: number;
  grammarPunctuationMistakes: number;
  backspaces: number;
  corrections: number;
  totalTypingTimeSec: number;
  firstAttemptAccuracyPct: number;
  consistencyPct: number;
}

export type SkillCheckGrade = 'perfect' | 'great' | 'good' | 'miss' | 'critical';

export interface SkillCheckOutcome {
  grade: SkillCheckGrade;
  points: number;
  timeDeltaSec: number;
  complication: string | null;
}

export type HidingSpotId = 'counter' | 'pantry' | 'fridge' | 'cabinet';

export interface HidingSpot {
  id: HidingSpotId;
  label: string;
  shortcut: string;
  description: string;
}

export type SantaAlertState = 'DISTANT' | 'APPROACHING' | 'WARNING' | 'DOOR_CHECK' | 'CAUGHT';

export interface StealthStats {
  timesHidden: number;
  successfulDodges: number;
  closeCalls: number;
  timeSpentHidingSec: number;
  stealthScore: number;
}

export type RankGrade = 'S+' | 'S' | 'A' | 'B' | 'C' | 'D';

export interface RankBreakdown {
  totalScore: number;
  baseScore: number;
  difficultyMultiplier: number;
  recipeTier: 1 | 2 | 3;
  grade: RankGrade;
  title: string;
  foodQualityPct: number;
  components: {
    typingAccuracyScore: number; // out of 350
    speedConsistencyScore: number; // out of 200
    cookingMasteryScore: number; // out of 200
    platingQualityScore: number; // out of 150
    stealthTimeScore: number; // out of 100
    extraBakedBonus: number;
  };
}

export interface RunRecord {
  id: string;
  playerName?: string;
  timestamp: number;
  recipeId: string;
  recipeName: string;
  difficulty: DifficultyMode;
  victory: boolean;
  failureReason?: 'caught' | 'timeout';
  completionTimeSec: number;
  timeRemainingSec: number;
  typing: AggregateTypingStats;
  cookingScore: number;
  skillCheckBreakdown: Record<SkillCheckGrade, number>;
  ingredientMistakes: number;
  platingScore: number;
  stealth: StealthStats;
  rank: RankBreakdown;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  typingSounds: boolean;
  reducedMotion: boolean;
}

export interface PersistedProfile {
  lastPlayerName?: string;
  runs: RunRecord[];
  achievements: {
    extraBakedChampion: boolean;
    perfectChef: boolean;
    ghostBaker: boolean;
    allRecipesCleared: string[];
  };
  settings: GameSettings;
}
