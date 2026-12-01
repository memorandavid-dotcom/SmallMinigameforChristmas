import { useState } from 'react';
import { Settings, Trash2, X } from 'lucide-react';
import type { GameSettings } from '../../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResetRecords: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  onResetRecords,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#5a3c2a] bg-[#1a110d] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#402b1e] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-[#f1c47b]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-[#fff5e8]">Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="rounded-lg border border-[#4f3526] bg-[#261913] p-2 text-[#e6d3bc] hover:bg-[#35231b]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6 text-sm text-[#e8d6be]">
          {/* Audio Sliders */}
          <div className="space-y-4">
            <label className="block">
              <div className="mb-1 flex justify-between text-xs font-medium">
                <span>Master Volume</span>
                <span className="font-mono-tabular">
                  {Math.round(settings.masterVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, masterVolume: Number(e.target.value) })
                }
                className="w-full accent-[#d98b34]"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-xs font-medium">
                <span>Background Music Volume</span>
                <span className="font-mono-tabular">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })
                }
                className="w-full accent-[#d98b34]"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-xs font-medium">
                <span>Sound Effects Volume</span>
                <span className="font-mono-tabular">
                  {Math.round(settings.sfxVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })
                }
                className="w-full accent-[#d98b34]"
              />
            </label>
          </div>

          {/* Toggles */}
          <div className="space-y-3 border-t border-[#3b271c] pt-4">
            <label className="flex cursor-pointer items-center justify-between">
              <span>Mute All Audio</span>
              <input
                type="checkbox"
                checked={settings.muted}
                onChange={(e) => onUpdateSettings({ ...settings, muted: e.target.checked })}
                className="h-4 w-4 accent-[#d98b34]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Keystroke Sound Effects</span>
              <input
                type="checkbox"
                checked={settings.typingSounds}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, typingSounds: e.target.checked })
                }
                className="h-4 w-4 accent-[#d98b34]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Reduced Motion</span>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, reducedMotion: e.target.checked })
                }
                className="h-4 w-4 accent-[#d98b34]"
              />
            </label>
          </div>

          {/* Reset Records */}
          <div className="border-t border-[#3b271c] pt-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-2 rounded-lg border border-red-800/70 bg-red-950/40 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-950/80"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear Local Records &amp; Statistics</span>
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-red-600/70 bg-red-950/60 p-3 text-xs">
                <span className="text-red-100">Erase all personal records?</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded border border-[#5a3c2a] px-3 py-1.5 text-[#e8d6be]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetRecords();
                      setConfirmReset(false);
                    }}
                    className="rounded bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-500"
                  >
                    Confirm Erase
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
