import { BookOpen, Trophy, BarChart3, Settings, Play, Flame } from 'lucide-react';
import { RECIPES } from '../game/recipes';
import type { DifficultyMode, PersistedProfile, Recipe } from '../game/types';

interface TitleScreenProps {
  difficulty: DifficultyMode;
  selectedRecipe: Recipe;
  profile: PersistedProfile;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onSelectRecipe: (recipe: Recipe) => void;
  onStartGame: () => void;
  onOpenRecipes: () => void;
  onOpenRankings: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export function TitleScreen({
  difficulty,
  selectedRecipe,
  profile,
  onSelectDifficulty,
  onSelectRecipe,
  onStartGame,
  onOpenRecipes,
  onOpenRankings,
  onOpenStats,
  onOpenSettings,
}: TitleScreenProps) {
  const bestRun = profile.runs
    .filter((r) => r.difficulty === difficulty && r.victory)
    .sort((a, b) => b.rank.totalScore - a.rank.totalScore)[0];

  return (
    <main className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#160f0c]">
      {/* Illustrated Key-Art Backdrop with Left-Third Negative Space */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src="/src/assets/images/title_kitchen_bg_1796105547052.jpg"
          alt="Warm candlelit Christmas bakery kitchen at midnight"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#130c09] via-[#130c09]/88 to-[#130c09]/25 lg:via-[#130c09]/75" />
      </div>

      {/* Main Content Anchored in Left Negative Space */}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-10 sm:px-10">
        <div className="max-w-xl space-y-6">
          {/* Bespoke SVG Crest & Display Title */}
          <div className="space-y-3">
            <svg
              viewBox="0 0 48 48"
              className="h-11 w-11"
              aria-hidden="true"
            >
              <circle cx="24" cy="24" r="21" fill="#2a1a12" stroke="#e6a64c" strokeWidth="2" />
              <path
                d="M17 31c4-4 10-10 14-14M20 17c-3 3-4 8-2 10 2 2 7 1 10-2 3-3 4-8 2-10-2-2-7-1-10 2z"
                fill="none"
                stroke="#f5d59c"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="33" cy="14" r="3" fill="#c9362b" />
              <circle cx="36" cy="18" r="2.5" fill="#c9362b" />
            </svg>

            <h1 className="font-display text-4xl font-bold leading-tight text-[#fff7eb] text-balance sm:text-5xl lg:text-6xl">
              Santa&apos;s Secret Kitchen
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-[#dfd0bc] sm:text-base">
              Whip up Santa&apos;s midnight treat before he walks through the door. Type the kitchen
              steps, nail the stove timing, and duck out of sight when sleigh bells ring.
            </p>
          </div>

          {/* Mode Selector */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#cba36b]">Choose Your Shift</div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSelectDifficulty('normal')}
                data-testid="mode-normal-btn"
                className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                  difficulty === 'normal'
                    ? 'border-[#e6a64c] bg-[#2c1d15] text-[#fff7eb]'
                    : 'border-[#452e21] bg-[#1a110d]/90 text-[#bfa78d] hover:border-[#78513a]'
                }`}
              >
                <div className="text-sm font-bold">Normal Mode</div>
                <div className="mt-0.5 text-[11px] opacity-85">
                  Short prompts · Forgiving typing · Relaxed timer
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSelectDifficulty('extra_baked')}
                data-testid="mode-extra-baked-btn"
                className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                  difficulty === 'extra_baked'
                    ? 'border-[#e65c4c] bg-[#331614] text-[#fff7eb]'
                    : 'border-[#452e21] bg-[#1a110d]/90 text-[#bfa78d] hover:border-[#78513a]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-bold">
                  <Flame className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <span>Extra Baked Mode</span>
                </div>
                <div className="mt-0.5 text-[11px] opacity-85">
                  Full steps · Exact punctuation · 1.35x+ score boost
                </div>
              </button>
            </div>
          </div>

          {/* Active Recipe Picker */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="title-recipe-select" className="text-xs font-semibold text-[#cba36b]">
              Tonight&apos;s Dish:
            </label>
            <select
              id="title-recipe-select"
              value={selectedRecipe.id}
              onChange={(e) => {
                const found = RECIPES.find((r) => r.id === e.target.value);
                if (found) onSelectRecipe(found);
              }}
              className="flex-1 rounded-lg border border-[#4e3425] bg-[#1c130e] px-3 py-2 text-sm font-medium text-[#fff5e8] focus:border-[#e6a64c] focus:outline-none"
            >
              {RECIPES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} (Tier {r.difficultyTier})
                </option>
              ))}
            </select>
          </div>

          {/* Primary Play Action */}
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onStartGame}
              data-start="true"
              data-testid="play-game-btn"
              className="flex items-center gap-2.5 rounded-xl bg-[#d98b34] px-7 py-3.5 text-base font-bold text-[#170e09] shadow-lg transition-colors hover:bg-[#e89c46]"
            >
              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
              <span>Play Game</span>
            </button>

            {bestRun && (
              <div className="text-xs text-[#cbb59d]">
                Personal Best ({difficulty === 'extra_baked' ? 'Extra Baked' : 'Normal'}):{' '}
                <strong className="font-mono-tabular text-[#f1c47b]">
                  {bestRun.rank.totalScore} pts ({bestRun.rank.grade})
                </strong>
              </div>
            )}
          </div>

          {/* Secondary Menu Actions */}
          <nav aria-label="Game Menu" className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={onOpenRecipes}
              className="flex items-center gap-2 rounded-lg border border-[#4a3223] bg-[#1d130f]/95 px-3.5 py-2 text-xs font-semibold text-[#f3e4d0] hover:border-[#e6a64c]"
            >
              <BookOpen className="h-4 w-4 text-[#f1c47b]" aria-hidden="true" />
              <span>Recipe Collection</span>
            </button>

            <button
              type="button"
              onClick={onOpenRankings}
              data-testid="open-leaderboard-btn"
              className="flex items-center gap-2 rounded-lg border border-[#4a3223] bg-[#1d130f]/95 px-3.5 py-2 text-xs font-semibold text-[#f3e4d0] hover:border-[#e6a64c]"
            >
              <Trophy className="h-4 w-4 text-[#f1c47b]" aria-hidden="true" />
              <span>Leaderboard</span>
            </button>

            <button
              type="button"
              onClick={onOpenStats}
              className="flex items-center gap-2 rounded-lg border border-[#4a3223] bg-[#1d130f]/95 px-3.5 py-2 text-xs font-semibold text-[#f3e4d0] hover:border-[#e6a64c]"
            >
              <BarChart3 className="h-4 w-4 text-[#f1c47b]" aria-hidden="true" />
              <span>Statistics</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-2 rounded-lg border border-[#4a3223] bg-[#1d130f]/95 px-3.5 py-2 text-xs font-semibold text-[#f3e4d0] hover:border-[#e6a64c]"
            >
              <Settings className="h-4 w-4 text-[#f1c47b]" aria-hidden="true" />
              <span>Settings</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Bottom Safe Margin Control Hint */}
      <div className="relative z-20 mx-auto w-full max-w-7xl px-6 pb-5 sm:px-10">
        <div className="text-xs text-[#9c846d]">
          Enter Start · Type Kitchen Steps · Space Stove Dial · Tab or 1-4 Hide · Esc Pause
        </div>
      </div>
    </main>
  );
}
