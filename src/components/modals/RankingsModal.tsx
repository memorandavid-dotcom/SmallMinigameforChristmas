import { useState } from 'react';
import { Trophy, X, Award } from 'lucide-react';
import type { DifficultyMode, PersistedProfile } from '../../game/types';
import { computeCareerStats } from '../../game/storage';

interface RankingsModalProps {
  profile: PersistedProfile;
  onClose: () => void;
}

export function RankingsModal({ profile, onClose }: RankingsModalProps) {
  const [filter, setFilter] = useState<'all' | DifficultyMode>('all');

  const filteredRuns = profile.runs
    .filter((r) => (filter === 'all' ? true : r.difficulty === filter))
    .slice()
    .sort((a, b) => b.rank.totalScore - a.rank.totalScore);

  const stats = computeCareerStats(profile.runs, filter);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kitchen Leaderboard"
      data-testid="leaderboard-dialog"
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#120b08]/95 p-4 sm:py-8"
    >
      <div className="mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-[#5a3c2a] bg-[#1a110d] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#402b1e] bg-[#1a110d] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-[#f1c47b]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-[#fff5e8]">
              Kitchen Leaderboard
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Kitchen Leaderboard"
            className="rounded-lg border border-[#4f3526] bg-[#261913] p-2 text-[#e6d3bc] hover:bg-[#35231b]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-lg border border-[#4a3223] bg-[#140d0a] p-1">
              {(['all', 'normal', 'extra_baked'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFilter(m)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filter === m
                      ? 'bg-[#d98b34] text-[#170e09]'
                      : 'text-[#cbb59d] hover:text-[#fff5e8]'
                  }`}
                >
                  {m === 'all' ? 'All Modes' : m === 'normal' ? 'Normal Mode' : 'Extra Baked'}
                </button>
              ))}
            </div>

            <div className="font-mono-tabular text-xs text-[#cbb59d]">
              Best: <strong className="text-[#f1c47b]">{stats.bestOverallScore}</strong> · Avg:{' '}
              <strong className="text-[#fff5e8]">{stats.averageScore}</strong>
              {stats.lastScoreDelta !== null && (
                <>
                  {' '}
                  · Last Change:{' '}
                  <strong
                    className={stats.lastScoreDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}
                  >
                    {stats.lastScoreDelta >= 0 ? `+${stats.lastScoreDelta}` : stats.lastScoreDelta}
                  </strong>
                </>
              )}
            </div>
          </div>

          {/* Achievements Strip */}
          <div className="divide-y divide-[#332219] rounded-xl border border-[#442d20] bg-[#160f0c] sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#fff5e8]">
                <Award
                  className={`h-4 w-4 ${
                    profile.achievements.extraBakedChampion ? 'text-amber-400' : 'text-[#6c5543]'
                  }`}
                  aria-hidden="true"
                />
                <span>Extra Baked Master</span>
              </div>
              <p className="mt-1 text-xs text-[#b59d84]">
                {profile.achievements.extraBakedChampion
                  ? 'Unlocked! Cleared a dish on Extra Baked.'
                  : 'Complete any dish on Extra Baked Mode.'}
              </p>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#fff5e8]">
                <Award
                  className={`h-4 w-4 ${
                    profile.achievements.perfectChef ? 'text-emerald-400' : 'text-[#6c5543]'
                  }`}
                  aria-hidden="true"
                />
                <span>Master Chef (S / S+)</span>
              </div>
              <p className="mt-1 text-xs text-[#b59d84]">
                {profile.achievements.perfectChef
                  ? 'Unlocked! Earned S or S+ rank.'
                  : 'Earn an S or S+ performance grade.'}
              </p>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#fff5e8]">
                <Award
                  className={`h-4 w-4 ${
                    profile.achievements.ghostBaker ? 'text-sky-400' : 'text-[#6c5543]'
                  }`}
                  aria-hidden="true"
                />
                <span>Silent Night Baker</span>
              </div>
              <p className="mt-1 text-xs text-[#b59d84]">
                {profile.achievements.ghostBaker
                  ? 'Unlocked! Dodged Santa twice in one shift.'
                  : 'Hide successfully twice in one winning run.'}
              </p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#b59d84]">
            <strong className="text-[#f1c47b]">Difficulty-Scaled Scoring: </strong>
            Base performance (up to 1,000 pts across typing precision, stove timing, plating, and
            stealth) is multiplied by recipe difficulty (Tier 1: 1.0x · Tier 2: 1.15x · Tier 3:
            1.30x) and shift mode (Normal: 1.0x · Extra Baked: 1.35x + 100 bonus). Higher
            difficulty earns higher leaderboard scores.
          </p>

          {filteredRuns.length === 0 ? (
            <div className="border-t border-[#3b271c] py-10 text-center text-sm text-[#bfa78d]">
              No completed runs yet for this mode. Bake a dish to claim your spot!
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#442d20]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-[#442d20] bg-[#261913] text-[#d6bfa7]">
                  <tr>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Chef</th>
                    <th className="px-3 py-2.5">Rank</th>
                    <th className="px-3 py-2.5">Recipe</th>
                    <th className="px-3 py-2.5">Mode</th>
                    <th className="px-3 py-2.5">Score</th>
                    <th className="px-3 py-2.5">WPM / Acc</th>
                    <th className="px-3 py-2.5">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#332219] bg-[#1c120e] text-[#f5e7d5]">
                  {filteredRuns.slice(0, 20).map((run, idx) => (
                    <tr key={run.id} className="hover:bg-[#261913]">
                      <td className="px-3 py-2.5 font-mono-tabular text-[#a9917a]">{idx + 1}</td>
                      <td className="px-3 py-2.5 font-semibold text-[#fff5e8]">
                        {run.playerName || 'Anonymous Chef'}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-[#f1c47b]">
                        {run.rank.grade} · {run.rank.title}
                      </td>
                      <td className="px-3 py-2.5">{run.recipeName}</td>
                      <td className="px-3 py-2.5 text-[#cbb59d]">
                        {run.difficulty === 'extra_baked' ? 'Extra Baked' : 'Normal'}
                      </td>
                      <td className="px-3 py-2.5 font-mono-tabular font-bold">
                        {run.rank.totalScore}
                      </td>
                      <td className="px-3 py-2.5 font-mono-tabular">
                        {run.typing.wpm} WPM · {run.typing.accuracyPct}%
                      </td>
                      <td className="px-3 py-2.5 font-mono-tabular">
                        {run.completionTimeSec.toFixed(1)}s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
