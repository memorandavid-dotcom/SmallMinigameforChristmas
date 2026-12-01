import { EyeOff, ShieldCheck, AlertTriangle } from 'lucide-react';
import { HIDING_SPOTS } from '../game/stealthEngine';
import type { HidingSpotId, SantaAlertState } from '../game/types';

interface HidingDrawerProps {
  isHidden: boolean;
  activeSpotId: HidingSpotId | null;
  hideStaminaSec: number;
  maxHideStaminaSec: number;
  santaAlert: SantaAlertState;
  alertTimerSec: number;
  onSelectSpot: (spotId: HidingSpotId) => void;
  onUnhide: () => void;
}

export function HidingDrawer({
  isHidden,
  activeSpotId,
  hideStaminaSec,
  maxHideStaminaSec,
  santaAlert,
  alertTimerSec,
  onSelectSpot,
  onUnhide,
}: HidingDrawerProps) {
  const staminaPct = Math.round((hideStaminaSec / Math.max(1, maxHideStaminaSec)) * 100);
  const activeSpot = HIDING_SPOTS.find((s) => s.id === activeSpotId);

  return (
    <aside className="rounded-xl border border-[#4c3425] bg-[#1d130f] p-4 shadow-md">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <EyeOff className="h-4 w-4 text-[#f1c47b]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#fff5e8]">
            Hiding Spots
          </h2>
        </div>
        <span className="font-mono-tabular text-xs text-[#baa38a]">
          Breath {staminaPct}%
        </span>
      </div>

      {/* Breath / Hide Stamina Bar */}
      <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-[#110b08]">
        <div
          className={`h-full transition-all duration-150 ${
            staminaPct < 30 ? 'bg-amber-400' : 'bg-emerald-500'
          }`}
          style={{ width: `${staminaPct}%` }}
        />
      </div>

      {/* Santa Warning Banner */}
      {(santaAlert === 'WARNING' || santaAlert === 'DOOR_CHECK') && (
        <div
          className={`mb-3 rounded-lg border px-3 py-2.5 text-xs ${
            santaAlert === 'DOOR_CHECK'
              ? 'border-red-500 bg-red-950/90 text-red-100'
              : 'border-amber-500 bg-amber-950/85 text-amber-100'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {santaAlert === 'DOOR_CHECK'
                ? `Santa is peeking inside! (${alertTimerSec.toFixed(1)}s)`
                : `Sleigh bells outside — ${alertTimerSec.toFixed(1)}s!`}
            </span>
          </div>
          <p className="mt-1 opacity-90">
            {isHidden
              ? 'Hold still until his boots move away.'
              : 'Duck into cover below or hit Tab!'}
          </p>
        </div>
      )}

      {isHidden && activeSpot ? (
        <div className="rounded-lg border border-emerald-500/60 bg-emerald-950/50 p-4 text-emerald-100">
          <div className="flex items-center gap-2 font-semibold text-emerald-300">
            <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Tucked into: {activeSpot.label}</span>
          </div>
          <p className="mt-1.5 text-xs text-emerald-100/85">{activeSpot.description}</p>
          <p className="mt-2 text-[11px] text-amber-200/90">
            Cooking pauses while you hide, though Santa keeps walking.
          </p>
          <button
            type="button"
            onClick={onUnhide}
            disabled={santaAlert === 'DOOR_CHECK'}
            className="mt-3 w-full rounded-lg border border-emerald-400 bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {santaAlert === 'DOOR_CHECK'
              ? 'Shh — Santa Is Looking...'
              : 'Back to the Stove [Tab]'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
          {HIDING_SPOTS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => onSelectSpot(spot.id)}
              data-testid={`hide-spot-${spot.id}`}
              className="group flex items-start justify-between gap-2 rounded-lg border border-[#4a3223] bg-[#281a14] px-3 py-2.5 text-left transition-colors hover:border-[#e6a64c] hover:bg-[#322119]"
            >
              <div>
                <div className="text-xs font-semibold text-[#fff5e8]">{spot.label}</div>
                <div className="mt-0.5 text-[11px] leading-snug text-[#b59d84]">
                  {spot.description}
                </div>
              </div>
              <span className="shrink-0 rounded border border-[#5d402e] bg-[#1a100c] px-1.5 py-0.5 font-mono-tabular text-[11px] text-[#f1c47b]">
                [{spot.shortcut}]
              </span>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}
