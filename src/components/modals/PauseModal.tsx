import { Play, RotateCcw, Home, Volume2, VolumeX } from 'lucide-react';

interface PauseModalProps {
  recipeName: string;
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onToggleMute: () => void;
}

export function PauseModal({
  recipeName,
  muted,
  onResume,
  onRestart,
  onMainMenu,
  onToggleMute,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#5c3e2c] bg-[#1b120e] p-6 shadow-2xl">
        <div className="text-xs font-medium text-[#f1c47b]">Kitchen Paused</div>
        <h2 className="mt-1 font-display text-2xl font-bold text-[#fff5e8]">
          Take a Breather
        </h2>
        <p className="mt-1 text-sm text-[#bfa78d]">
          Preparing {recipeName}. Santa&apos;s arrival timer is paused.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 rounded-lg bg-[#d98b34] px-4 py-3 text-sm font-bold text-[#170e09] hover:bg-[#e89c46]"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Resume Cooking [Esc]</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center justify-center gap-2 rounded-lg border border-[#4e3425] bg-[#261913] px-4 py-2.5 text-sm font-semibold text-[#f5e7d5] hover:bg-[#33221a]"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{muted ? 'Unmute Audio' : 'Mute Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-2 rounded-lg border border-[#4e3425] bg-[#261913] px-4 py-2.5 text-sm font-semibold text-[#f5e7d5] hover:bg-[#33221a]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Restart Recipe</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="flex items-center justify-center gap-2 rounded-lg border border-[#4e3425] bg-[#160e0b] px-4 py-2.5 text-sm font-semibold text-[#cbb59d] hover:bg-[#231712] hover:text-[#fff5e8]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
