import { useState } from 'react';
import { RotateCcw, Home, Trophy, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import type { RunRecord } from '../game/types';

interface ResultScreenProps {
  run: RunRecord;
  previousBestScore: number | null;
  recipeImagePath: string;
  onRetry: () => void;
  onMainMenu: () => void;
}

export function ResultScreen({
  run,
  previousBestScore,
  recipeImagePath,
  onRetry,
  onMainMenu,
}: ResultScreenProps) {
  const [showAllTyping, setShowAllTyping] = useState(false);

  const isNewRecord =
    run.victory &&
    (previousBestScore === null || run.rank.totalScore > previousBestScore);

  const delta =
    previousBestScore !== null ? run.rank.totalScore - previousBestScore : null;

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
              {run.difficulty === 'extra_baked' ? 'Extra Baked' : 'Normal Shift'} ·{' '}
              {run.recipeName}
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
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#5d4230]">Score</span>
                  <span
                    data-testid="result-score"
                    className="font-mono-tabular font-bold text-[#8a4f1b]"
                  >
                    {run.rank.totalScore} / 1000
                  </span>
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
                onClick={onRetry}
                data-start="true"
                data-testid="retry-btn"
                className="flex items-center gap-2 rounded-xl bg-[#d98b34] px-6 py-3 text-sm font-bold text-[#170e09] hover:bg-[#e89c46]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onMainMenu}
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
