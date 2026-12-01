import { useState } from 'react';
import { BarChart3, X } from 'lucide-react';
import type { DifficultyMode, PersistedProfile } from '../../game/types';
import { computeCareerStats } from '../../game/storage';

interface StatisticsModalProps {
  profile: PersistedProfile;
  onClose: () => void;
}

export function StatisticsModal({ profile, onClose }: StatisticsModalProps) {
  const [filter, setFilter] = useState<'all' | DifficultyMode>('all');
  const stats = computeCareerStats(profile.runs, filter);

  const typingRows = [
    { label: 'Highest Speed (WPM)', value: `${stats.highestWpm}` },
    { label: 'Highest Characters/Min (CPM)', value: `${stats.highestCpm}` },
    { label: 'Best Typing Accuracy', value: `${stats.bestAccuracy}%` },
    { label: 'Best Grammar & Punctuation', value: `${stats.bestGrammarAccuracy}%` },
    {
      label: 'Fewest Corrections',
      value: stats.fewestCorrections !== null ? `${stats.fewestCorrections}` : '—',
    },
    {
      label: 'Fewest Spelling Mistakes',
      value: stats.fewestSpellingMistakes !== null ? `${stats.fewestSpellingMistakes}` : '—',
    },
  ];

  const kitchenRows = [
    { label: 'Dishes Served / Attempts', value: `${stats.victories} / ${stats.totalRuns}` },
    {
      label: 'Fastest Shift Time',
      value: stats.fastestTimeSec !== null ? `${stats.fastestTimeSec.toFixed(1)}s` : '—',
    },
    { label: 'Highest Stove Skill Score', value: `${stats.highestCookingScore}%` },
    { label: 'Highest Plating Score', value: `${stats.highestPlatingScore}%` },
    { label: 'Best Overall Score', value: `${stats.bestOverallScore}` },
    {
      label: 'Average Speed & Accuracy',
      value: `${stats.averageWpm} WPM · ${stats.averageAccuracy}%`,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lifetime Statistics"
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#120b08]/95 p-4 sm:py-8"
    >
      <div className="mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-[#5a3c2a] bg-[#1a110d] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#402b1e] bg-[#1a110d] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-[#f1c47b]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-[#fff5e8]">
              Chef Career Notebook
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Statistics"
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
              Normal Best: <strong className="text-[#fff5e8]">{stats.normalBestScore}</strong> ·
              Extra Baked Best:{' '}
              <strong className="text-amber-300">{stats.extraBakedBestScore}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-[#442d20] bg-[#160f0c] p-5">
              <h3 className="mb-3 font-display text-base font-semibold text-[#f1c47b]">
                Typing Craft
              </h3>
              <dl className="divide-y divide-[#2d1e16] text-sm">
                {typingRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between py-2.5">
                    <dt className="text-[#bfa78d]">{row.label}</dt>
                    <dd className="font-mono-tabular font-bold text-[#fff5e8]">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-xl border border-[#442d20] bg-[#160f0c] p-5">
              <h3 className="mb-3 font-display text-base font-semibold text-[#f1c47b]">
                Kitchen &amp; Dishes
              </h3>
              <dl className="divide-y divide-[#2d1e16] text-sm">
                {kitchenRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between py-2.5">
                    <dt className="text-[#bfa78d]">{row.label}</dt>
                    <dd className="font-mono-tabular font-bold text-[#fff5e8]">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
