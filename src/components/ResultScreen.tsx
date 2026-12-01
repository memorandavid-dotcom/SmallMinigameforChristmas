import { useState } from 'react';
import {
  RotateCcw,
  Home,
  Trophy,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  UserPlus,
} from 'lucide-react';
import type { RunRecord } from '../game/types';

interface ResultScreenProps {
  run: RunRecord;
  previousBestScore: number | null;
  recipeImagePath: string;
  initialPlayerName?: string;
  onSavePlayerName: (name: string) => void;
  onOpenLeaderboard: () => void;
  onRetry: () => void;
  onMainMenu: () => void;
}

export function ResultScreen({
  run,
  previousBestScore,
  recipeImagePath,
  initialPlayerName = '',
  onSavePlayerName,
  onOpenLeaderboard,
  onRetry,
  onMainMenu,
}: ResultScreenProps) {
  const [showAllTyping, setShowAllTyping] = useState(false);
  const [playerName, setPlayerName] = useState(initialPlayerName);
  const [nameSaved, setNameSaved] = useState(false);

  const isNewRecord =
    run.victory &&
    (previousBestScore === null || run.rank.totalScore > previousBestScore);

  const delta =
    previousBestScore !== null ? run.rank.totalScore - previousBestScore : null;

  const commitNameIfTyped = () => {
    const trimmed = playerName.trim();
    if (!nameSaved && trimmed.length > 0) {
      onSavePlayerName(trimmed);
      setNameSaved(true);
    }
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePlayerName(playerName);
    setNameSaved(true);
  };

  const allTwelveTypingMetrics = [
    { k: 'WPM', v: `${run.typing.wpm}` },
    { k: 'CPM', v: `${run.typing.cpm}` },
    { k: 'Accuracy', v: `${run.typing.accuracyPct}%` },
    { k: 'First-Try Acc', v: `${run.typing.firstAttemptAccuracyPct}%` },
    { k: 'Clean Words', v: `${run.typing.correctWords}` },
    { k: 'Missed Words', v: `${run.typing.incorrectWords}` },
    { k: 'Typos', v: `${run.typing.spellingMistakes}` },
    { k: 'Punct / Caps', v: `${run.typing.grammarPunctuationMistakes}` },
    { k: 'Backspaces', v: `${run.typing.backspaces}` },
    { k: 'Corrections', v: `${run.typing.corrections}` },
    { k: 'Typing Time', v: `${run.typing.totalTypingTimeSec}s` },
    { k: 'Pace Steadiness', v: `${run.typing.consistencyPct}%` },
  ];

  return (
    <main className="relative z-20 flex min-h-screen items-center justify-center bg-[#140d0a] px-4 py-8">
      <div className="w-full max-w-5xl overflow-hidden rounded-2xl border border-[#5c3e2c] bg-[#1c120e] shadow-2xl">
        {/* Top Banner */}
        <div
          className={`flex flex-wrap items-center justify-between gap-4 border-b px-6 py-5 ${
            run.victory
              ? 'border-emerald-700/50 bg-emerald-950/35'
              : 'border-red-800/60 bg-red-950/40'
          }`}
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#f1c47b]">
              {run.difficulty === 'extra_baked' ? 'Extra Baked' : 'Normal Shift'} · Tier{' '}
              {run.rank.recipeTier} · {run.recipeName}
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold text-[#fff5e8]">
              {run.victory
                ? 'Served Warm to Santa!'
                : run.failureReason === 'caught'
                  ? 'Santa Spotted You!'
                  : 'Santa Made It Home First'}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {isNewRecord && (
              <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-950/70 px-3 py-1.5 text-xs font-bold text-amber-200">
                <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>New Best</span>
              </div>
            )}
            <div className="text-right">
              <div className="text-xs text-[#bfa78d]">Chef Grade</div>
              <div
                data-testid="result-grade"
                className="font-display text-3xl font-bold text-[#f1c47b]"
              >
                {run.rank.grade} · {run.rank.title}
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-[270px_1fr]">
          {/* Dish Art + Food Quality */}
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-[#cfb894] bg-[#f5ead6] text-[#291a12]">
              <img
                src={recipeImagePath}
                alt={run.recipeName}
                referrerPolicy="no-referrer"
                className={`h-44 w-full object-cover ${run.victory ? '' : 'grayscale opacity-70'}`}
              />
              <div className="divide-y divide-[#dcc7a6] p-4 text-xs">
                <div className="flex items-center justify-between pb-2">
                  <span className="text-[#5d4230]">Dish Quality</span>
                  <span className="font-mono-tabular font-bold text-[#206642]">
                    {run.rank.foodQualityPct}%
                  </span>
                </div>
                <div className="py-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[#5d4230]">Final Score</span>
                    <span
                      data-testid="result-score"
                      className="font-mono-tabular font-bold text-[#8a4f1b]"
                    >
                      {run.rank.totalScore} pts
                    </span>
                  </div>
                  <div className="mt-0.5 text-right font-mono-tabular text-[11px] text-[#78573d]">
                    Base {run.rank.baseScore} × {run.rank.difficultyMultiplier.toFixed(2)}x
                    {run.rank.components.extraBakedBonus > 0
                      ? ` + ${run.rank.components.extraBakedBonus} bonus`
                      : ''}
                  </div>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#5d4230]">Total Time</span>
                  <span className="font-mono-tabular font-semibold text-[#22140d]">
                    {run.completionTimeSec.toFixed(1)}s
                  </span>
                </div>
                {delta !== null && (
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-[#5d4230]">Vs Personal Best</span>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        delta >= 0 ? 'text-[#206642]' : 'text-[#9a2e2e]'
                      }`}
                    >
                      {delta >= 0 ? `+${delta}` : delta} pts
                    </span>
                  </div>
                )}
              </div>
            </div>

            {!run.victory && (
              <div className="flex items-start gap-2 rounded-lg border border-red-700/60 bg-red-950/35 p-3 text-xs text-red-100">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                <span>
                  {run.failureReason === 'caught'
                    ? 'Hit Tab or 1–4 when sleigh bells ring so Santa sees an empty kitchen.'
                    : 'Keep a steady rhythm and hit Gold skill checks (+1.5s) to beat Santa home.'}
                </span>
              </div>
            )}
          </div>

          {/* Chef Scorecard */}
          <div className="space-y-5">
            {/* End-of-Game Leaderboard Name Entry */}
            <div className="rounded-xl border border-[#5c3e2c] bg-[#241712] p-4">
              {!nameSaved ? (
                <form onSubmit={handleNameSubmit} className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#f1c47b]">
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <label htmlFor="leaderboard-player-name">
                      What&apos;s your name for the Kitchen Leaderboard?
                    </label>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="leaderboard-player-name"
                      data-testid="player-name-input"
                      type="text"
                      maxLength={32}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Enter your chef name..."
                      className="flex-1 rounded-lg border border-[#614431] bg-[#140c09] px-3.5 py-2 text-sm text-[#fff5e8] placeholder-[#7c6553] focus:border-[#e6a64c] focus:outline-none"
                    />
                    <button
                      type="submit"
                      data-testid="save-leaderboard-btn"
                      className="rounded-lg bg-[#d98b34] px-4 py-2 text-xs font-bold text-[#170e09] transition-colors hover:bg-[#e89c46]"
                    >
                      Save to Leaderboard
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Added to leaderboard as{' '}
                      <strong className="text-[#fff5e8]">
                        {run.playerName || 'Anonymous Chef'}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNameSaved(false)}
                      className="text-xs font-medium text-[#cba36b] hover:text-[#fff5e8]"
                    >
                      Edit name
                    </button>
                    <button
                      type="button"
                      data-testid="view-leaderboard-btn"
                      onClick={onOpenLeaderboard}
                      className="flex items-center gap-1.5 rounded-lg border border-[#5a3d2b] bg-[#1a100c] px-3 py-1.5 text-xs font-semibold text-[#f1c47b] hover:border-[#e6a64c]"
                    >
                      <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>View Leaderboard</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 4-Metric Highlight Strip */}
            <div className="grid grid-cols-2 divide-y divide-[#3a261b] border-y border-[#3a261b] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-3 py-3">
                <div className="text-[11px] uppercase tracking-wider text-[#b59d84]">Speed</div>
                <div className="mt-0.5 font-mono-tabular text-2xl font-bold text-[#fff5e8]">
                  {run.typing.wpm} <span className="text-xs font-normal text-[#bfa78d]">WPM</span>
                </div>
              </div>
              <div className="px-3 py-3">
                <div className="text-[11px] uppercase tracking-wider text-[#b59d84]">Accuracy</div>
                <div className="mt-0.5 font-mono-tabular text-2xl font-bold text-emerald-400">
                  {run.typing.accuracyPct}%
                </div>
              </div>
              <div className="px-3 py-3">
                <div className="text-[11px] uppercase tracking-wider text-[#b59d84]">Stove Skill</div>
                <div className="mt-0.5 font-mono-tabular text-2xl font-bold text-[#f1c47b]">
                  {run.cookingScore}%
                </div>
              </div>
              <div className="px-3 py-3">
                <div className="text-[11px] uppercase tracking-wider text-[#b59d84]">Stealth</div>
                <div className="mt-0.5 font-mono-tabular text-2xl font-bold text-[#fff5e8]">
                  {run.stealth.stealthScore}%
                </div>
              </div>
            </div>

            {/* Clean Two-Column Kitchen & Stealth Ledger */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <h2 className="border-b border-[#3a261b] pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#cba36b]">
                  Cooking &amp; Plating
                </h2>
                <dl className="mt-2 divide-y divide-[#2d1d14] text-xs text-[#e6d5bf]">
                  <div className="flex justify-between py-1.5">
                    <dt>Perfect / Great / Good</dt>
                    <dd className="font-mono-tabular font-semibold">
                      {run.skillCheckBreakdown.perfect} / {run.skillCheckBreakdown.great} /{' '}
                      {run.skillCheckBreakdown.good}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <dt>Misses &amp; Burns</dt>
                    <dd className="font-mono-tabular font-semibold">
                      {run.skillCheckBreakdown.miss} / {run.skillCheckBreakdown.critical}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <dt>Wrong Ingredients</dt>
                    <dd className="font-mono-tabular font-semibold">{run.ingredientMistakes}</dd>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <dt>Plating Precision</dt>
                    <dd className="font-mono-tabular font-semibold">{run.platingScore}%</dd>
                  </div>
                </dl>
              </div>

              <div>
                <h2 className="border-b border-[#3a261b] pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#cba36b]">
                  Stealth &amp; Escape
                </h2>
                <dl className="mt-2 divide-y divide-[#2d1d14] text-xs text-[#e6d5bf]">
                  <div className="flex justify-between py-1.5">
                    <dt>Door Checks Dodged</dt>
                    <dd className="font-mono-tabular font-semibold">{run.stealth.successfulDodges}</dd>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <dt>Times Hidden</dt>
                    <dd className="font-mono-tabular font-semibold">{run.stealth.timesHidden}</dd>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <dt>Time Under Cover</dt>
                    <dd className="font-mono-tabular font-semibold">
                      {run.stealth.timeSpentHidingSec}s
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <dt>Time Left on Clock</dt>
                    <dd className="font-mono-tabular font-semibold">
                      {run.timeRemainingSec.toFixed(1)}s
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Expandable Full 12 Typing Metrics */}
            <div className="border-t border-[#3a261b] pt-3">
              <button
                type="button"
                onClick={() => setShowAllTyping((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#f1c47b] hover:text-[#ffd99b]"
              >
                {showAllTyping ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {showAllTyping ? 'Hide detailed typing breakdown' : 'Show all 12 typing metrics'}
                </span>
              </button>

              {showAllTyping && (
                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 border-t border-[#2d1d14] pt-3 text-xs sm:grid-cols-3">
                  {allTwelveTypingMetrics.map((item) => (
                    <div key={item.k} className="flex items-center justify-between py-0.5">
                      <dt className="text-[#b59d84]">{item.k}</dt>
                      <dd className="font-mono-tabular font-semibold text-[#fff5e8]">{item.v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  commitNameIfTyped();
                  onRetry();
                }}
                data-start="true"
                data-testid="retry-btn"
                className="flex items-center gap-2 rounded-xl bg-[#d98b34] px-6 py-3 text-sm font-bold text-[#170e09] hover:bg-[#e89c46]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  commitNameIfTyped();
                  onMainMenu();
                }}
                data-testid="main-menu-btn"
                className="flex items-center gap-2 rounded-xl border border-[#523727] bg-[#261913] px-5 py-3 text-sm font-semibold text-[#f5e7d5] hover:bg-[#33221a]"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
