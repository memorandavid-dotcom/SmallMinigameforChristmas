import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Utensils, BellRing } from 'lucide-react';
import { RECIPES } from './game/recipes';
import type {
  CookingPhase,
  DifficultyMode,
  GameScreenState,
  GameSettings,
  HidingSpotId,
  PersistedProfile,
  Recipe,
  RunRecord,
  SkillCheckGrade,
  SkillCheckOutcome,
  TypingPromptMetrics,
} from './game/types';
import { aggregateTypingStats } from './game/typingEngine';
import { computeSkillCheckAverage } from './game/skillCheckEngine';
import {
  computeStealthStats,
  createInitialStealthState,
  getSantaProximityPct,
  HIDING_SPOTS,
  stepStealthSimulation,
  toggleHideState,
  type StealthSimulationState,
} from './game/stealthEngine';
import { calculatePerformanceRank } from './game/rankingEngine';
import {
  createDefaultProfile,
  loadProfile,
  recordRunToProfile,
  saveProfile,
  updateRunPlayerName,
} from './game/storage';
import { audioEngine } from './game/audioEngine';
import { SnowCanvas } from './components/SnowCanvas';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { HidingDrawer } from './components/HidingDrawer';
import { TypingConsole } from './components/TypingConsole';
import { IngredientCollectionPhase } from './components/phases/IngredientCollectionPhase';
import { SkillCheckCanvas } from './components/phases/SkillCheckCanvas';
import { PlatingPhase } from './components/phases/PlatingPhase';
import { RecipeCollectionModal } from './components/modals/RecipeCollectionModal';
import { RankingsModal } from './components/modals/RankingsModal';
import { StatisticsModal } from './components/modals/StatisticsModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { PauseModal } from './components/modals/PauseModal';
import { ResultScreen } from './components/ResultScreen';

type TitleModal = 'none' | 'recipes' | 'rankings' | 'stats' | 'settings';

export default function App() {
  const [profile, setProfile] = useState<PersistedProfile>(() => loadProfile());
  const [screen, setScreen] = useState<GameScreenState>('title');
  const [titleModal, setTitleModal] = useState<TitleModal>('none');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe>(RECIPES[0]);

  // Active Gameplay State
  const [phase, setPhase] = useState<CookingPhase>('RECIPE_DISCOVERY');
  const [subStepIdx, setSubStepIdx] = useState(0);
  const [stealth, setStealth] = useState<StealthSimulationState>(() =>
    createInitialStealthState(RECIPES[0].santaArrivalSec.normal, 'normal')
  );
  const [liveStats, setLiveStats] = useState({ wpm: 0, cpm: 0, accuracyPct: 100, corrections: 0 });
  const [penaltyToast, setPenaltyToast] = useState<string | null>(null);
  const [completedRun, setCompletedRun] = useState<RunRecord | null>(null);
  const [previousBestBeforeRun, setPreviousBestBeforeRun] = useState<number | null>(null);
  const [showResultLeaderboard, setShowResultLeaderboard] = useState(false);

  // Accumulated Run Telemetry Refs
  const promptMetricsRef = useRef<TypingPromptMetrics[]>([]);
  const skillOutcomesRef = useRef<SkillCheckOutcome[]>([]);
  const ingredientMistakesRef = useRef(0);
  const platingMetricsRef = useRef<TypingPromptMetrics[]>([]);
  const runStartTimestampRef = useRef(0);
  const prevAlertRef = useRef(stealth.santaAlert);
  const runEndedRef = useRef(false);

  // Sync audio settings
  useEffect(() => {
    audioEngine.updateSettings(profile.settings);
  }, [profile.settings]);

  // Sync document.body.dataset.state for testability & game shell state
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  const finishRun = useCallback(
    (victory: boolean, finalStealth: StealthSimulationState, failureReason?: 'caught' | 'timeout') => {
      if (runEndedRef.current) return;
      runEndedRef.current = true;
      audioEngine.stopMusic();
      if (victory) {
        audioEngine.playVictory();
      } else {
        audioEngine.playGameOver();
      }

      const typingAgg = aggregateTypingStats(promptMetricsRef.current);
      const cookingScore = computeSkillCheckAverage(skillOutcomesRef.current);
      const platingAgg = aggregateTypingStats(platingMetricsRef.current);
      const platingScore = platingMetricsRef.current.length > 0 ? platingAgg.accuracyPct : victory ? 100 : 40;
      const stealthStats = computeStealthStats(finalStealth);

      const skillCheckBreakdown: Record<SkillCheckGrade, number> = {
        perfect: 0,
        great: 0,
        good: 0,
        miss: 0,
        critical: 0,
      };
      for (const o of skillOutcomesRef.current) {
        skillCheckBreakdown[o.grade] += 1;
      }

      const rank = calculatePerformanceRank({
        victory,
        difficulty,
        recipeTier: selectedRecipe.difficultyTier,
        typing: typingAgg,
        cookingScore,
        ingredientMistakes: ingredientMistakesRef.current,
        platingScore,
        stealth: stealthStats,
        timeRemainingSec: finalStealth.timeRemainingSec,
        totalArrivalSec: finalStealth.totalArrivalSec,
      });

      const completionTimeSec = Number(
        Math.max(1, (performance.now() - runStartTimestampRef.current) / 1000).toFixed(1)
      );

      const priorBest = profile.runs
        .filter((r) => r.difficulty === difficulty && r.victory)
        .reduce<number | null>(
          (best, r) => (best === null || r.rank.totalScore > best ? r.rank.totalScore : best),
          null
        );
      setPreviousBestBeforeRun(priorBest);

      const runRecord: RunRecord = {
        id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        playerName: profile.lastPlayerName?.trim() || 'Anonymous Chef',
        timestamp: Date.now(),
        recipeId: selectedRecipe.id,
        recipeName: selectedRecipe.name,
        difficulty,
        victory,
        failureReason,
        completionTimeSec,
        timeRemainingSec: Number(finalStealth.timeRemainingSec.toFixed(1)),
        typing: typingAgg,
        cookingScore,
        skillCheckBreakdown,
        ingredientMistakes: ingredientMistakesRef.current,
        platingScore,
        stealth: stealthStats,
        rank,
      };

      const nextProfile = recordRunToProfile(profile, runRecord);
      setProfile(nextProfile);
      setCompletedRun(runRecord);
      setScreen('gameover');
    },
    [difficulty, profile, selectedRecipe]
  );

  const startNewRun = useCallback(
    (recipeOverride?: Recipe, modeOverride?: DifficultyMode) => {
      const targetRecipe = recipeOverride ?? selectedRecipe;
      const targetMode = modeOverride ?? difficulty;
      if (recipeOverride) setSelectedRecipe(recipeOverride);
      if (modeOverride) setDifficulty(modeOverride);

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      promptMetricsRef.current = [];
      skillOutcomesRef.current = [];
      ingredientMistakesRef.current = 0;
      platingMetricsRef.current = [];
      runEndedRef.current = false;
      runStartTimestampRef.current = performance.now();

      const arrivalSec = targetRecipe.santaArrivalSec[targetMode];
      const initialStealth = createInitialStealthState(arrivalSec, targetMode);
      prevAlertRef.current = initialStealth.santaAlert;

      setStealth(initialStealth);
      setPhase('RECIPE_DISCOVERY');
      setSubStepIdx(0);
      setLiveStats({ wpm: 0, cpm: 0, accuracyPct: 100, corrections: 0 });
      setPenaltyToast(null);
      setCompletedRun(null);
      setShowResultLeaderboard(false);
      setTitleModal('none');
      setScreen('playing');

      audioEngine.setSantaAlertMusic('DISTANT');
      audioEngine.startMusic();
    },
    [difficulty, selectedRecipe]
  );

  // Support ?autostart=1
  const autostartHandledRef = useRef(false);
  useEffect(() => {
    if (autostartHandledRef.current) return;
    autostartHandledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startNewRun(RECIPES[0], 'normal');
    }
  }, [startNewRun]);

  // Title Screen Enter/Space Quick Start when no modal is open
  useEffect(() => {
    if (screen !== 'title' || titleModal !== 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        startNewRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, titleModal, startNewRun]);

  // Global Playing / Paused keyboard shortcuts (Esc to Pause/Resume, Tab/1-4 to Hide)
  useEffect(() => {
    if (screen !== 'playing' && screen !== 'paused') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (screen === 'playing') {
          audioEngine.stopMusic();
          setScreen('paused');
        } else if (screen === 'paused') {
          audioEngine.startMusic();
          setScreen('playing');
        }
        return;
      }

      if (screen !== 'playing') return;

      if (e.key === 'Tab') {
        e.preventDefault();
        setStealth((prev) => {
          const next = toggleHideState(prev, prev.activeSpotId ?? 'counter');
          if (next.isHidden !== prev.isHidden) {
            audioEngine.playHideToggle(next.isHidden);
          }
          return next;
        });
        return;
      }

      // 1-4 quick hide hotkeys when not typing inside an input OR holding Alt/Ctrl,
      // Wait: since typing inputs don't use raw digits in normal recipes unless Extra Baked quantities,
      // let's check if activeElement is an input! If activeElement is NOT an input (e.g. SkillCheck phase or hidden), 1-4 hides immediately;
      // and if Alt+1..4 is pressed anytime, it hides too!
      const isInInput = document.activeElement instanceof HTMLInputElement;
      if (!isInInput || e.altKey) {
        const spot = HIDING_SPOTS.find((s) => s.shortcut === e.key);
        if (spot) {
          e.preventDefault();
          setStealth((prev) => {
            const next = toggleHideState(prev, spot.id);
            if (next.isHidden !== prev.isHidden) {
              audioEngine.playHideToggle(next.isHidden);
            }
            return next;
          });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen]);

  // Santa Arrival & Stealth Simulation Tick
  useEffect(() => {
    if (screen !== 'playing') return;
    let lastTick = performance.now();

    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - lastTick) / 1000;
      lastTick = now;

      setStealth((prev) => {
        if (prev.santaAlert === 'CAUGHT') return prev;
        const next = stepStealthSimulation(prev, dt, difficulty);

        if (next.santaAlert !== prevAlertRef.current) {
          prevAlertRef.current = next.santaAlert;
          audioEngine.setSantaAlertMusic(next.santaAlert);
          if (
            next.santaAlert === 'APPROACHING' ||
            next.santaAlert === 'WARNING' ||
            next.santaAlert === 'DOOR_CHECK'
          ) {
            audioEngine.playSantaCue(next.santaAlert);
          }
        }

        if (next.santaAlert === 'CAUGHT') {
          window.setTimeout(() => {
            finishRun(false, next, next.caughtReason ?? 'caught');
          }, 50);
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [screen, difficulty, finishRun]);

  // Helper to show temporary penalty toast
  const triggerToast = (msg: string) => {
    setPenaltyToast(msg);
    window.setTimeout(() => {
      setPenaltyToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  // Phase Transition Handlers
  const recordPromptMetrics = (metrics: TypingPromptMetrics) => {
    promptMetricsRef.current.push(metrics);
    const agg = aggregateTypingStats(promptMetricsRef.current);
    setLiveStats({
      wpm: agg.wpm,
      cpm: agg.cpm,
      accuracyPct: agg.accuracyPct,
      corrections: agg.corrections,
    });
  };

  const handleDiscoveryTyped = (metrics: TypingPromptMetrics) => {
    recordPromptMetrics(metrics);
    setPhase('INGREDIENT_COLLECTION');
    setSubStepIdx(0);
  };

  const handleIngredientMistake = (reason: string) => {
    ingredientMistakesRef.current += 1;
    setStealth((prev) => ({
      ...prev,
      timeRemainingSec: Math.max(1, prev.timeRemainingSec - 4),
    }));
    triggerToast(`${reason} (-4s)`);
  };

  const handleIngredientsComplete = () => {
    setPhase('INGREDIENT_PREPARATION');
    setSubStepIdx(0);
  };

  const prepLimit =
    difficulty === 'normal'
      ? Math.min(selectedRecipe.ingredients.length, selectedRecipe.normalPrepCount ?? 3)
      : selectedRecipe.ingredients.length;

  const handlePrepStepTyped = (metrics: TypingPromptMetrics) => {
    audioEngine.playChop();
    recordPromptMetrics(metrics);
    if (subStepIdx + 1 < prepLimit) {
      setSubStepIdx((i) => i + 1);
    } else {
      setPhase('MIXING');
      setSubStepIdx(0);
    }
  };

  const handleMixingStepTyped = (metrics: TypingPromptMetrics) => {
    audioEngine.playMix();
    recordPromptMetrics(metrics);
    const steps = selectedRecipe.mixingSteps[difficulty];
    if (subStepIdx + 1 < steps.length) {
      setSubStepIdx((i) => i + 1);
    } else {
      setPhase('COOKING_SKILL_CHECK');
      setSubStepIdx(0);
    }
  };

  const handleSkillOutcome = useCallback((outcome: SkillCheckOutcome) => {
    skillOutcomesRef.current.push(outcome);
    if (outcome.timeDeltaSec !== 0) {
      setStealth((prev) => ({
        ...prev,
        timeRemainingSec: Math.max(1, prev.timeRemainingSec + outcome.timeDeltaSec),
      }));
    }
    if (outcome.complication) {
      triggerToast(outcome.complication);
    }
  }, []);

  const handleCookingComplete = useCallback(() => {
    setPhase('PLATING');
    setSubStepIdx(0);
  }, []);

  const handlePlatingStepTyped = (metrics: TypingPromptMetrics) => {
    recordPromptMetrics(metrics);
    platingMetricsRef.current.push(metrics);
    if (subStepIdx + 1 < selectedRecipe.platingSteps.length) {
      setSubStepIdx((i) => i + 1);
    } else {
      setPhase('SERVING');
      setSubStepIdx(0);
    }
  };

  const handleServingTyped = (metrics: TypingPromptMetrics) => {
    recordPromptMetrics(metrics);
    finishRun(true, stealth);
  };

  const handleToggleHide = (spotId?: HidingSpotId) => {
    setStealth((prev) => {
      const next = toggleHideState(prev, spotId ?? prev.activeSpotId ?? 'counter');
      if (next.isHidden !== prev.isHidden) {
        audioEngine.playHideToggle(next.isHidden);
      }
      return next;
    });
  };

  const handleUpdateSettings = (nextSettings: GameSettings) => {
    const nextProfile: PersistedProfile = { ...profile, settings: nextSettings };
    setProfile(nextProfile);
    saveProfile(nextProfile);
  };

  const handleResetRecords = () => {
    const fresh = createDefaultProfile();
    fresh.settings = profile.settings;
    setProfile(fresh);
    saveProfile(fresh);
  };

  const handleSaveRunPlayerName = (runId: string, rawName: string) => {
    const nextProfile = updateRunPlayerName(profile, runId, rawName);
    setProfile(nextProfile);
    const updatedRun = nextProfile.runs.find((r) => r.id === runId);
    if (updatedRun) {
      setCompletedRun(updatedRun);
    }
  };

  const proximityPct = getSantaProximityPct(stealth);

  // Environmental lighting shift based on Santa proximity
  const kitchenAtmosphereOverlay =
    stealth.santaAlert === 'DOOR_CHECK'
      ? 'bg-red-950/35'
      : stealth.santaAlert === 'WARNING'
        ? 'bg-amber-950/25'
        : stealth.santaAlert === 'APPROACHING'
          ? 'bg-sky-950/20'
          : 'bg-transparent';

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#160f0c] text-[#fff5e8]">
      <SnowCanvas
        alertState={screen === 'playing' ? stealth.santaAlert : 'DISTANT'}
        reducedMotion={profile.settings.reducedMotion}
      />

      {screen === 'title' && (
        <TitleScreen
          difficulty={difficulty}
          selectedRecipe={selectedRecipe}
          profile={profile}
          onSelectDifficulty={setDifficulty}
          onSelectRecipe={setSelectedRecipe}
          onStartGame={() => startNewRun()}
          onOpenRecipes={() => setTitleModal('recipes')}
          onOpenRankings={() => setTitleModal('rankings')}
          onOpenStats={() => setTitleModal('stats')}
          onOpenSettings={() => setTitleModal('settings')}
        />
      )}

      {(screen === 'playing' || screen === 'paused') && (
        <div
          className={`relative z-20 flex min-h-screen flex-col transition-colors duration-500 ${kitchenAtmosphereOverlay}`}
        >
          <TopHud
            recipeName={selectedRecipe.name}
            difficulty={difficulty}
            phase={phase}
            timeRemainingSec={stealth.timeRemainingSec}
            santaProximityPct={proximityPct}
            santaAlert={stealth.santaAlert}
            isHidden={stealth.isHidden}
            liveWpm={liveStats.wpm}
            liveAccuracy={liveStats.accuracyPct}
            muted={profile.settings.muted}
            onToggleMute={() =>
              handleUpdateSettings({ ...profile.settings, muted: !profile.settings.muted })
            }
            onPause={() => {
              audioEngine.stopMusic();
              setScreen('paused');
            }}
            onToggleQuickHide={() => handleToggleHide()}
          />

          <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_320px]">
            {/* Central Kitchen Workspace */}
            <section className="space-y-4">
              {penaltyToast && (
                <div
                  role="status"
                  className="rounded-lg border border-red-500/80 bg-red-950/90 px-4 py-2.5 text-xs font-semibold text-red-100"
                >
                  {penaltyToast}
                </div>
              )}

              {/* PHASE 1: RECIPE DISCOVERY */}
              {phase === 'RECIPE_DISCOVERY' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-5 rounded-xl border border-[#cfb894] bg-[#f5ead6] p-5 text-[#291a12] shadow-md md:grid-cols-[190px_1fr]">
                    <img
                      src={selectedRecipe.imagePath}
                      alt={selectedRecipe.name}
                      referrerPolicy="no-referrer"
                      className="h-40 w-full rounded-lg border border-[#cfb894] object-cover"
                    />
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#8a4f1b]">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        <span>Tonight&apos;s Order for Santa</span>
                      </div>
                      <h2 className="font-display text-2xl font-bold text-[#22140d]">
                        {selectedRecipe.name}
                      </h2>
                      <p className="text-sm text-[#573c2a]">{selectedRecipe.description}</p>
                      <div className="border-t border-[#dcc7a6] pt-2 text-xs text-[#4b3222]">
                        <strong className="text-[#22140d]">On the Pantry List: </strong>
                        {selectedRecipe.ingredients
                          .map((i) => `${i.name} (${i.quantity})`)
                          .join(' · ')}
                      </div>
                    </div>
                  </div>

                  <TypingConsole
                    promptKey={`discovery-${selectedRecipe.id}`}
                    targetText={selectedRecipe.discoveryPrompt[difficulty]}
                    difficulty={difficulty}
                    disabled={stealth.isHidden || screen === 'paused'}
                    label="Step 1 · Confirm the Recipe"
                    helperText="Type the note above to head over to the pantry."
                    onPromptComplete={handleDiscoveryTyped}
                    onLiveStatsChange={setLiveStats}
                  />
                </div>
              )}

              {/* PHASE 2: INGREDIENT COLLECTION */}
              {phase === 'INGREDIENT_COLLECTION' && (
                <IngredientCollectionPhase
                  requiredIngredients={selectedRecipe.ingredients}
                  distractors={selectedRecipe.distractors}
                  difficulty={difficulty}
                  disabled={stealth.isHidden || screen === 'paused'}
                  onMistake={handleIngredientMistake}
                  onComplete={handleIngredientsComplete}
                />
              )}

              {/* PHASE 3: INGREDIENT PREPARATION */}
              {phase === 'INGREDIENT_PREPARATION' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#4c3425] pb-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#f1c47b]">
                        <Utensils className="h-4 w-4" aria-hidden="true" />
                        <span>Chopping Board</span>
                      </div>
                      <h3 className="mt-1 font-display text-xl font-bold text-[#fff5e8]">
                        {selectedRecipe.ingredients[subStepIdx].name}{' '}
                        <span className="text-base font-normal text-[#cbb59d]">
                          ({selectedRecipe.ingredients[subStepIdx].quantity})
                        </span>
                      </h3>
                      <p className="mt-0.5 text-xs text-[#bfa78d]">
                        {selectedRecipe.ingredients[subStepIdx].category} ·{' '}
                        {selectedRecipe.ingredients[subStepIdx].prepType}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-[#e6a64c]">
                      Prep {subStepIdx + 1} of {prepLimit}
                    </span>
                  </div>

                  <TypingConsole
                    promptKey={`prep-${selectedRecipe.ingredients[subStepIdx].id}-${subStepIdx}`}
                    targetText={
                      difficulty === 'extra_baked' &&
                      selectedRecipe.ingredients[subStepIdx].extraBakedPrepInstruction
                        ? selectedRecipe.ingredients[subStepIdx].extraBakedPrepInstruction!
                        : selectedRecipe.ingredients[subStepIdx].prepInstruction
                    }
                    difficulty={difficulty}
                    disabled={stealth.isHidden || screen === 'paused'}
                    label={`Prep ${subStepIdx + 1} of ${prepLimit}`}
                    helperText="Type the prep step to get this ingredient ready."
                    onPromptComplete={handlePrepStepTyped}
                    onLiveStatsChange={setLiveStats}
                  />
                </div>
              )}

              {/* PHASE 4: MIXING AND COMBINING */}
              {phase === 'MIXING' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#4c3425] pb-3">
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#fff5e8]">
                        Mixing Bowl
                      </h3>
                      <p className="mt-0.5 text-xs text-[#bfa78d]">
                        Bring the batter together before firing up the stove.
                      </p>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-[#f1c47b]">
                      Mix {subStepIdx + 1} of {selectedRecipe.mixingSteps[difficulty].length}
                    </span>
                  </div>

                  <TypingConsole
                    promptKey={`mix-${subStepIdx}`}
                    targetText={selectedRecipe.mixingSteps[difficulty][subStepIdx]}
                    difficulty={difficulty}
                    disabled={stealth.isHidden || screen === 'paused'}
                    label={`Mixing Step ${subStepIdx + 1} of ${selectedRecipe.mixingSteps[difficulty].length}`}
                    helperText="Type each mixing step to combine the ingredients."
                    onPromptComplete={handleMixingStepTyped}
                    onLiveStatsChange={setLiveStats}
                  />
                </div>
              )}

              {/* PHASE 5: COOKING SKILL CHECKS */}
              {phase === 'COOKING_SKILL_CHECK' && (
                <SkillCheckCanvas
                  steps={selectedRecipe.cookingSteps}
                  difficulty={difficulty}
                  disabled={stealth.isHidden || screen === 'paused'}
                  reducedMotion={profile.settings.reducedMotion}
                  onOutcome={handleSkillOutcome}
                  onComplete={handleCookingComplete}
                />
              )}

              {/* PHASE 6: PLATING AND PRESENTATION */}
              {phase === 'PLATING' && (
                <PlatingPhase
                  recipeName={selectedRecipe.name}
                  imagePath={selectedRecipe.imagePath}
                  platingSteps={selectedRecipe.platingSteps}
                  currentStepIdx={subStepIdx}
                  difficulty={difficulty}
                  disabled={stealth.isHidden || screen === 'paused'}
                  onStepTyped={handlePlatingStepTyped}
                  onLiveStatsChange={setLiveStats}
                />
              )}

              {/* PHASE 7: FINAL SERVING */}
              {phase === 'SERVING' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-4 border-b border-[#5b4129] pb-4">
                    <BellRing className="h-7 w-7 shrink-0 text-[#f1c47b]" aria-hidden="true" />
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#fff5e8]">
                        Hearth Table — Serve Before Santa Enters
                      </h3>
                      <p className="mt-0.5 text-xs text-[#d6c2aa]">
                        Set the dish down cleanly and slip out before he catches you!
                      </p>
                    </div>
                  </div>

                  <TypingConsole
                    promptKey={`serving-${selectedRecipe.id}`}
                    targetText={selectedRecipe.servingPrompt[difficulty]}
                    difficulty={difficulty}
                    disabled={stealth.isHidden || screen === 'paused'}
                    label="Final Step · Serve the Dish"
                    helperText="Type the serving note to leave the treat for Santa."
                    onPromptComplete={handleServingTyped}
                    onLiveStatsChange={setLiveStats}
                  />
                </div>
              )}
            </section>

            {/* Right Column: Stealth & Hiding Spots */}
            <HidingDrawer
              isHidden={stealth.isHidden}
              activeSpotId={stealth.activeSpotId}
              hideStaminaSec={stealth.hideStaminaSec}
              maxHideStaminaSec={stealth.maxHideStaminaSec}
              santaAlert={stealth.santaAlert}
              alertTimerSec={stealth.alertPhaseTimerSec}
              onSelectSpot={(id) => handleToggleHide(id)}
              onUnhide={() => handleToggleHide()}
            />
          </main>
        </div>
      )}

      {screen === 'gameover' && completedRun && (
        <ResultScreen
          run={completedRun}
          previousBestScore={previousBestBeforeRun}
          recipeImagePath={selectedRecipe.imagePath}
          initialPlayerName={profile.lastPlayerName ?? ''}
          onSavePlayerName={(name) => handleSaveRunPlayerName(completedRun.id, name)}
          onOpenLeaderboard={() => setShowResultLeaderboard(true)}
          onRetry={() => startNewRun()}
          onMainMenu={() => {
            audioEngine.stopMusic();
            setShowResultLeaderboard(false);
            setScreen('title');
          }}
        />
      )}

      {screen === 'gameover' && showResultLeaderboard && (
        <RankingsModal profile={profile} onClose={() => setShowResultLeaderboard(false)} />
      )}

      {screen === 'paused' && (
        <PauseModal
          recipeName={selectedRecipe.name}
          muted={profile.settings.muted}
          onResume={() => {
            audioEngine.startMusic();
            setScreen('playing');
          }}
          onRestart={() => startNewRun()}
          onMainMenu={() => {
            audioEngine.stopMusic();
            setScreen('title');
          }}
          onToggleMute={() =>
            handleUpdateSettings({ ...profile.settings, muted: !profile.settings.muted })
          }
        />
      )}

      {screen === 'title' && titleModal === 'recipes' && (
        <RecipeCollectionModal
          selectedRecipeId={selectedRecipe.id}
          difficulty={difficulty}
          clearedRecipeIds={profile.achievements.allRecipesCleared}
          onSelectAndPlay={(recipe) => startNewRun(recipe, difficulty)}
          onClose={() => setTitleModal('none')}
        />
      )}

      {screen === 'title' && titleModal === 'rankings' && (
        <RankingsModal profile={profile} onClose={() => setTitleModal('none')} />
      )}

      {screen === 'title' && titleModal === 'stats' && (
        <StatisticsModal profile={profile} onClose={() => setTitleModal('none')} />
      )}

      {screen === 'title' && titleModal === 'settings' && (
        <SettingsModal
          settings={profile.settings}
          onUpdateSettings={handleUpdateSettings}
          onResetRecords={handleResetRecords}
          onClose={() => setTitleModal('none')}
        />
      )}
    </div>
  );
}
