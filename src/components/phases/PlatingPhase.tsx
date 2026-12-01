import { CheckCircle2, Sparkles } from 'lucide-react';
import type { DifficultyMode, PlatingStep, TypingPromptMetrics } from '../../game/types';
import { TypingConsole } from '../TypingConsole';

interface PlatingPhaseProps {
  recipeName: string;
  imagePath: string;
  platingSteps: PlatingStep[];
  currentStepIdx: number;
  difficulty: DifficultyMode;
  disabled: boolean;
  onStepTyped: (metrics: TypingPromptMetrics) => void;
  onLiveStatsChange: (stats: {
    wpm: number;
    cpm: number;
    accuracyPct: number;
    corrections: number;
  }) => void;
}

export function PlatingPhase({
  recipeName,
  imagePath,
  platingSteps,
  currentStepIdx,
  difficulty,
  disabled,
  onStepTyped,
  onLiveStatsChange,
}: PlatingPhaseProps) {
  const step = platingSteps[currentStepIdx];
  const progressPct = Math.round((currentStepIdx / Math.max(1, platingSteps.length)) * 100);

  if (!step) return null;

  const targetPrompt =
    difficulty === 'extra_baked' ? step.extraBakedInstruction : step.instruction;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-5 rounded-xl border border-[#cfb894] bg-[#f5ead6] p-4 text-[#291a12] shadow-md md:grid-cols-[210px_1fr]">
        {/* Dish Presentation Preview */}
        <div className="overflow-hidden rounded-lg border border-[#cfb894] bg-[#ead9bd]">
          <img
            src={imagePath}
            alt={recipeName}
            referrerPolicy="no-referrer"
            className="h-40 w-full object-cover transition-all duration-300"
            style={{
              filter: `brightness(${0.6 + (progressPct / 100) * 0.4}) saturate(${
                0.7 + (progressPct / 100) * 0.35
              })`,
            }}
          />
          <div className="flex items-center justify-between border-t border-[#d8c3a0] px-3 py-2 text-xs text-[#543a29]">
            <span>Plating Progress</span>
            <span className="font-mono-tabular font-bold text-[#8a4f1b]">{progressPct}%</span>
          </div>
        </div>

        {/* Plating Layers Checklist */}
        <div className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#8a4f1b]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Plating Counter</span>
            </div>
            <h3 className="mt-1 font-display text-xl font-bold text-[#22140d]">
              {recipeName}
            </h3>
            <div className="mt-3 divide-y divide-[#dcc7a6] border-y border-[#dcc7a6]">
              {platingSteps.map((s, idx) => {
                const done = idx < currentStepIdx;
                const active = idx === currentStepIdx;
                return (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between px-2 py-2 text-xs ${
                      done
                        ? 'text-[#236243]'
                        : active
                          ? 'bg-[#ebd8b8] font-semibold text-[#22140d]'
                          : 'text-[#7c614c]'
                    }`}
                  >
                    <span>
                      {idx + 1}. {s.layerLabel}
                    </span>
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-[#236243]" aria-hidden="true" />
                    ) : active ? (
                      <span className="text-[11px] font-semibold text-[#8a4f1b]">Now</span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <TypingConsole
        promptKey={`plating-${step.id}-${currentStepIdx}`}
        targetText={targetPrompt}
        difficulty={difficulty}
        disabled={disabled}
        label={`Finish Step ${currentStepIdx + 1} of ${platingSteps.length} · ${step.layerLabel}`}
        helperText="Type the finishing touch to add it to the plate."
        onPromptComplete={onStepTyped}
        onLiveStatsChange={onLiveStatsChange}
      />
    </div>
  );
}
