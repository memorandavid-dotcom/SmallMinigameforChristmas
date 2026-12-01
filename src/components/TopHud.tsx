import { Volume2, VolumeX, Pause, ShieldAlert, EyeOff, Bell } from 'lucide-react';
import { PHASE_LABELS, PHASE_ORDER } from '../game/types';
import type { CookingPhase, DifficultyMode, SantaAlertState } from '../game/types';

interface TopHudProps {
  recipeName: string;
  difficulty: DifficultyMode;
  phase: CookingPhase;
  timeRemainingSec: number;
  santaProximityPct: number;
  santaAlert: SantaAlertState;
  isHidden: boolean;
  liveWpm: number;
  liveAccuracy: number;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onToggleQuickHide: () => void;
}

export function TopHud({
  recipeName,
  difficulty,
  phase,
  timeRemainingSec,
  santaProximityPct,
  santaAlert,
  isHidden,
  liveWpm,
  liveAccuracy,
  muted,
  onToggleMute,
  onPause,
  onToggleQuickHide,
}: TopHudProps) {
  const phaseIdx = PHASE_ORDER.indexOf(phase);
  const mins = Math.floor(timeRemainingSec / 60);
  const secs = Math.floor(timeRemainingSec % 60);
  const formattedTime = `${mins}:${secs.toString().padStart(2, '0')}`;

  const alertColor =
    santaAlert === 'DOOR_CHECK'
      ? 'text-red-300 border-red-500/70 bg-red-950/90'
      : santaAlert === 'WARNING'
        ? 'text-amber-200 border-amber-500/70 bg-amber-950/85'
        : santaAlert === 'APPROACHING'
          ? 'text-sky-200 border-sky-500/60 bg-[#1a2232]'
          : 'text-[#e8d6be] border-[#4b3324] bg-[#1e140f]';

  const alertStatusText =
    santaAlert === 'DOOR_CHECK'
      ? 'SANTA AT THE DOOR!'
      : santaAlert === 'WARNING'
        ? 'Sleigh bells near — hide!'
        : santaAlert === 'APPROACHING'
          ? 'Footsteps in the snow...'
          : 'Quiet outside';

  return (
    <header className="sticky top-0 z-30 border-b border-[#4a3223] bg-[#170f0c]/95 px-3 py-2 sm:px-6 sm:py-3">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:gap-3">
        {/* Recipe & Phase Progress */}
        <div className="min-w-0 flex-1">
          <div className="hidden flex-wrap items-center gap-2 text-xs text-[#bfa78d] sm:flex">
            <span className="font-semibold text-[#f1c47b]">
              {difficulty === 'extra_baked' ? 'Extra Baked' : 'Normal Shift'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{recipeName}</span>
          </div>
          <div className="flex items-center gap-2 sm:mt-1 sm:gap-3">
            <span className="truncate font-display text-sm font-semibold text-[#fff5e8] sm:text-lg">
              Step {phaseIdx + 1} of 7 · {PHASE_LABELS[phase]}
            </span>
          </div>
        </div>

        {/* Santa Arrival & Stealth Proximity */}
        <div
          className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5 transition-colors sm:gap-4 sm:px-3.5 sm:py-2 ${alertColor}`}
          data-testid="santa-hud-panel"
        >
          <div className="flex items-center gap-1.5 sm:gap-2">
            {santaAlert === 'WARNING' || santaAlert === 'DOOR_CHECK' ? (
              <ShieldAlert className="h-4 w-4 shrink-0 text-red-400 sm:h-5 sm:w-5" aria-hidden="true" />
            ) : (
              <Bell className="h-3.5 w-3.5 shrink-0 text-[#f1c47b] sm:h-4 sm:w-4" aria-hidden="true" />
            )}
            <div className="hidden sm:block">
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
                {alertStatusText}
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <div className="h-2 w-24 overflow-hidden rounded-full bg-black/40 sm:w-32">
                  <div
                    className={`h-full transition-all duration-200 ${
                      santaAlert === 'DOOR_CHECK' || santaAlert === 'WARNING'
                        ? 'bg-red-500'
                        : santaAlert === 'APPROACHING'
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${santaProximityPct}%` }}
                  />
                </div>
                <span className="font-mono-tabular text-xs font-medium">
                  {santaProximityPct}%
                </span>
              </div>
            </div>
          </div>

          <div className="text-right sm:border-l sm:border-white/15 sm:pl-3">
            <div className="hidden text-[11px] uppercase tracking-wider opacity-75 sm:block">Arrival</div>
            <div
              data-testid="santa-timer"
              className={`font-mono-tabular text-sm font-bold sm:text-lg ${
                timeRemainingSec <= 25 ? 'text-red-400' : 'text-[#fff5e8]'
              }`}
            >
              {formattedTime}
            </div>
          </div>
        </div>

        {/* Live Metrics & Action Controls */}
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-4 border-r border-[#432c1f] pr-3 text-right lg:flex">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#a9917a]">WPM</div>
              <div className="font-mono-tabular text-base font-bold text-[#fff5e8]">
                {liveWpm}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#a9917a]">Accuracy</div>
              <div className="font-mono-tabular text-base font-bold text-emerald-400">
                {liveAccuracy}%
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleQuickHide}
            data-testid="quick-hide-btn"
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              isHidden
                ? 'border-emerald-400 bg-emerald-950/90 text-emerald-200 hover:bg-emerald-900'
                : santaAlert === 'WARNING' || santaAlert === 'DOOR_CHECK'
                  ? 'border-red-400 bg-red-700 text-white hover:bg-red-600'
                  : 'border-[#5a3d2b] bg-[#261913] text-[#f4e4cf] hover:bg-[#332219]'
            }`}
          >
            <EyeOff className="h-4 w-4" aria-hidden="true" />
            <span>{isHidden ? 'Unhide [Tab]' : 'Hide [Tab]'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#5a3d2b] bg-[#261913] text-[#e7d4bc] hover:bg-[#332219]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause Game"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#5a3d2b] bg-[#261913] text-[#e7d4bc] hover:bg-[#332219]"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Subtle 7-Step Phase Progress Strip */}
      <div className="mx-auto mt-2.5 grid max-w-7xl grid-cols-7 gap-1.5">
        {PHASE_ORDER.map((p, i) => {
          const done = i < phaseIdx;
          const active = i === phaseIdx;
          return (
            <div key={p} className="flex flex-col gap-1">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  done ? 'bg-emerald-500' : active ? 'bg-[#e6a64c]' : 'bg-[#342319]'
                }`}
              />
            </div>
          );
        })}
      </div>
    </header>
  );
}
