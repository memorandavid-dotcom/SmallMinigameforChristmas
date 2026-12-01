import type { GameSettings, SantaAlertState } from './types';

class KitchenAudioEngine {
  private ctx: AudioContext | null = null;
  private settings: GameSettings = {
    masterVolume: 0.75,
    musicVolume: 0.55,
    sfxVolume: 0.85,
    muted: false,
    typingSounds: true,
    reducedMotion: false,
  };
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private alertState: SantaAlertState = 'DISTANT';
  private isPlayingMusic = false;

  updateSettings(next: GameSettings): void {
    this.settings = { ...next };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getEffectiveGain(channel: 'music' | 'sfx'): number {
    if (this.settings.muted) return 0;
    const ch = channel === 'music' ? this.settings.musicVolume : this.settings.sfxVolume;
    return Math.max(0, Math.min(1, this.settings.masterVolume * ch));
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    channel: 'music' | 'sfx' = 'sfx',
    delaySec = 0
  ): void {
    const vol = this.getEffectiveGain(channel) * gainPeak;
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playKeyType(correct: boolean): void {
    if (!this.settings.typingSounds) return;
    if (correct) {
      const pitchJitter = 620 + Math.random() * 80;
      this.playTone(pitchJitter, 0.045, 'triangle', 0.14, 'sfx');
    } else {
      this.playTone(155, 0.11, 'sawtooth', 0.16, 'sfx');
    }
  }

  playPromptComplete(): void {
    this.playTone(523.25, 0.12, 'sine', 0.22, 'sfx', 0);
    this.playTone(659.25, 0.14, 'sine', 0.22, 'sfx', 0.07);
    this.playTone(783.99, 0.22, 'triangle', 0.25, 'sfx', 0.14);
  }

  playIngredientPick(valid: boolean): void {
    if (valid) {
      this.playTone(587.33, 0.09, 'triangle', 0.24, 'sfx', 0);
      this.playTone(880, 0.14, 'sine', 0.22, 'sfx', 0.06);
    } else {
      this.playTone(185, 0.16, 'sawtooth', 0.24, 'sfx', 0);
      this.playTone(140, 0.22, 'sawtooth', 0.22, 'sfx', 0.1);
    }
  }

  playChop(): void {
    this.playTone(240, 0.05, 'square', 0.15, 'sfx');
    this.playTone(420, 0.04, 'triangle', 0.12, 'sfx', 0.02);
  }

  playMix(): void {
    this.playTone(330, 0.09, 'sine', 0.18, 'sfx');
    this.playTone(440, 0.1, 'sine', 0.15, 'sfx', 0.05);
  }

  playCookingSizzle(): void {
    this.playTone(980, 0.06, 'triangle', 0.08, 'sfx');
  }

  playSkillCheckResult(grade: 'perfect' | 'great' | 'good' | 'miss' | 'critical'): void {
    if (grade === 'perfect') {
      this.playTone(783.99, 0.12, 'sine', 0.28, 'sfx', 0);
      this.playTone(1046.5, 0.24, 'triangle', 0.3, 'sfx', 0.08);
    } else if (grade === 'great') {
      this.playTone(659.25, 0.11, 'sine', 0.24, 'sfx', 0);
      this.playTone(880, 0.18, 'sine', 0.24, 'sfx', 0.07);
    } else if (grade === 'good') {
      this.playTone(523.25, 0.14, 'triangle', 0.2, 'sfx');
    } else if (grade === 'miss') {
      this.playTone(220, 0.18, 'sawtooth', 0.22, 'sfx');
    } else {
      this.playTone(165, 0.22, 'sawtooth', 0.3, 'sfx', 0);
      this.playTone(123, 0.32, 'square', 0.26, 'sfx', 0.12);
    }
  }

  playSantaCue(alert: SantaAlertState): void {
    if (alert === 'APPROACHING') {
      // Distant sleigh bell chime
      this.playTone(1318.5, 0.18, 'sine', 0.14, 'sfx', 0);
      this.playTone(1567.98, 0.22, 'sine', 0.12, 'sfx', 0.12);
    } else if (alert === 'WARNING') {
      // Urgent boots + double sleigh bell warning
      this.playTone(110, 0.18, 'triangle', 0.26, 'sfx', 0);
      this.playTone(146.83, 0.18, 'triangle', 0.24, 'sfx', 0.22);
      this.playTone(1396.9, 0.2, 'sine', 0.2, 'sfx', 0.1);
    } else if (alert === 'DOOR_CHECK') {
      // Heavy doorknob / footsteps
      this.playTone(92, 0.25, 'triangle', 0.32, 'sfx', 0);
      this.playTone(82, 0.28, 'triangle', 0.3, 'sfx', 0.25);
    }
  }

  playHideToggle(hiding: boolean): void {
    if (hiding) {
      this.playTone(280, 0.08, 'triangle', 0.18, 'sfx', 0);
      this.playTone(190, 0.14, 'sine', 0.16, 'sfx', 0.05);
    } else {
      this.playTone(220, 0.08, 'triangle', 0.16, 'sfx', 0);
      this.playTone(330, 0.12, 'sine', 0.16, 'sfx', 0.05);
    }
  }

  playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.26, 'triangle', 0.26, 'sfx', idx * 0.11);
    });
  }

  playGameOver(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.32, 'sawtooth', 0.2, 'sfx', idx * 0.15);
    });
  }

  setSantaAlertMusic(alert: SantaAlertState): void {
    this.alertState = alert;
  }

  startMusic(): void {
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.stepIdx = 0;

    // Cozy Christmas celesta arpeggio that shifts into tense minor pulse when Santa nears
    const cozyMelody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46];
    const tenseMelody = [261.63, 311.13, 392.0, 311.13, 246.94, 293.66, 369.99, 293.66];

    const tick = () => {
      if (!this.isPlayingMusic) return;
      const isTense = this.alertState === 'WARNING' || this.alertState === 'DOOR_CHECK';
      const isApproaching = this.alertState === 'APPROACHING';

      if (isTense) {
        const freq = tenseMelody[this.stepIdx % tenseMelody.length];
        this.playTone(freq, 0.24, 'triangle', 0.13, 'music');
        if (this.stepIdx % 2 === 0) {
          this.playTone(110, 0.18, 'sine', 0.16, 'music');
        }
      } else {
        const freq = cozyMelody[this.stepIdx % cozyMelody.length];
        this.playTone(freq, 0.36, 'sine', isApproaching ? 0.08 : 0.1, 'music');
        if (this.stepIdx % 4 === 0) {
          this.playTone(261.63, 0.48, 'triangle', 0.07, 'music');
        }
      }

      this.stepIdx++;
      const intervalMs = isTense ? 300 : isApproaching ? 420 : 540;
      this.musicTimer = window.setTimeout(tick, intervalMs);
    };

    this.musicTimer = window.setTimeout(tick, 350);
  }

  stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audioEngine = new KitchenAudioEngine();
