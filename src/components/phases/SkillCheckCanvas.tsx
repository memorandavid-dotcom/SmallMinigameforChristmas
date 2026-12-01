import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame } from 'lucide-react';
import type {
  CookingStep,
  DifficultyMode,
  SkillCheckOutcome,
} from '../../game/types';
import {
  createSkillCheckZone,
  evaluateSkillCheckHit,
  normalizeDeg,
  type SkillCheckZone,
} from '../../game/skillCheckEngine';
import { audioEngine } from '../../game/audioEngine';

interface SkillCheckCanvasProps {
  steps: CookingStep[];
  difficulty: DifficultyMode;
  disabled: boolean;
  reducedMotion: boolean;
  onOutcome: (outcome: SkillCheckOutcome) => void;
  onComplete: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function SkillCheckCanvas({
  steps,
  difficulty,
  disabled,
  reducedMotion,
  onOutcome,
  onComplete,
}: SkillCheckCanvasProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [checkIdx, setCheckIdx] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<SkillCheckOutcome | null>(null);

  const currentStep = steps[stepIdx];
  const requiredForStep = currentStep
    ? difficulty === 'extra_baked'
      ? currentStep.extraBakedChecks
      : currentStep.requiredChecks
    : 1;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const zoneRef = useRef<SkillCheckZone>(
    createSkillCheckZone(currentStep?.activity ?? 'stirring', difficulty, 0)
  );
  const needleDegRef = useRef(0);
  const hitstopRef = useRef(0);
  const sparksRef = useRef<Spark[]>([]);
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const stepIdxRef = useRef(stepIdx);
  const checkIdxRef = useRef(checkIdx);
  stepIdxRef.current = stepIdx;
  checkIdxRef.current = checkIdx;

  // Reset zone when step or check advances
  useEffect(() => {
    const step = steps[stepIdx];
    if (!step) return;
    zoneRef.current = createSkillCheckZone(step.activity, difficulty, checkIdx);
    needleDegRef.current = 0;
  }, [stepIdx, checkIdx, steps, difficulty]);

  const handleStrike = useCallback(() => {
    if (disabledRef.current) return;
    const step = steps[stepIdxRef.current];
    if (!step) return;

    const outcome = evaluateSkillCheckHit(
      needleDegRef.current,
      zoneRef.current,
      step.activity,
      difficulty
    );

    audioEngine.playSkillCheckResult(outcome.grade);
    setLastFeedback(outcome);
    onOutcome(outcome);

    // Hitstop & particle feedback
    hitstopRef.current = reducedMotion ? 0 : 0.12;
    const sparkColor =
      outcome.grade === 'perfect'
        ? '#f5c451'
        : outcome.grade === 'great' || outcome.grade === 'good'
          ? '#34d399'
          : '#f87171';
    const canvas = canvasRef.current;
    if (canvas) {
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const rad = ((needleDegRef.current - 90) * Math.PI) / 180;
      const sx = cx + Math.cos(rad) * 102;
      const sy = cy + Math.sin(rad) * 102;
      for (let i = 0; i < (outcome.grade === 'perfect' ? 18 : 10); i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 110;
        sparksRef.current.push({
          x: sx,
          y: sy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0.45,
          color: sparkColor,
        });
      }
    }

    const totalNeeded =
      difficulty === 'extra_baked' ? step.extraBakedChecks : step.requiredChecks;

    if (checkIdxRef.current + 1 < totalNeeded) {
      setCheckIdx((c) => c + 1);
    } else if (stepIdxRef.current + 1 < steps.length) {
      setStepIdx((s) => s + 1);
      setCheckIdx(0);
    } else {
      window.setTimeout(() => onComplete(), 280);
    }
  }, [steps, difficulty, onOutcome, onComplete, reducedMotion]);

  // Listen for Spacebar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && !disabledRef.current) {
        e.preventDefault();
        handleStrike();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStrike]);

  // 60FPS Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const drawArcDeg = (
      cx: number,
      cy: number,
      radius: number,
      startDeg: number,
      widthDeg: number,
      color: string,
      lineWidth: number
    ) => {
      const startRad = ((startDeg - 90) * Math.PI) / 180;
      const endRad = ((startDeg + widthDeg - 90) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startRad, endRad);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'butt';
      ctx.stroke();
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(rawDt, 0.05);
      lastTime = now;

      if (!disabledRef.current) {
        if (hitstopRef.current > 0) {
          hitstopRef.current = Math.max(0, hitstopRef.current - dt);
        } else {
          const z = zoneRef.current;
          needleDegRef.current = normalizeDeg(
            needleDegRef.current + z.direction * z.needleSpeedDegPerSec * dt
          );
        }
      }

      // Draw gauge
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const radius = 104;

      ctx.clearRect(0, 0, w, h);

      // Outer cast-iron stove ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 20, 0, Math.PI * 2);
      ctx.fillStyle = '#180f0b';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#6c4932';
      ctx.stroke();

      // Base track ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#332219';
      ctx.lineWidth = 22;
      ctx.stroke();

      const z = zoneRef.current;
      // Good zone (emerald)
      drawArcDeg(cx, cy, radius, z.startDeg, z.goodWidthDeg, '#10b981', 22);
      // Great zone (bright mint)
      const greatStart = z.startDeg + (z.goodWidthDeg - z.greatWidthDeg) / 2;
      drawArcDeg(cx, cy, radius, greatStart, z.greatWidthDeg, '#6ee7b7', 22);
      // Perfect zone (gold)
      const perfStart = z.startDeg + (z.goodWidthDeg - z.perfectWidthDeg) / 2;
      drawArcDeg(cx, cy, radius, perfStart, z.perfectWidthDeg, '#f5c451', 24);

      // Needle
      const needleRad = ((needleDegRef.current - 90) * Math.PI) / 180;
      const nx = cx + Math.cos(needleRad) * (radius + 14);
      const ny = cy + Math.sin(needleRad) * (radius + 14);
      const ix = cx + Math.cos(needleRad) * (radius - 26);
      const iy = cy + Math.sin(needleRad) * (radius - 26);

      ctx.beginPath();
      ctx.moveTo(ix, iy);
      ctx.lineTo(nx, ny);
      ctx.strokeStyle = '#fff7ed';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Center brass knob
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.fillStyle = '#291a13';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#d49a45';
      ctx.stroke();

      // Key hint inside center
      ctx.fillStyle = '#fff5e8';
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SPACE', cx, cy - 5);
      ctx.fillStyle = '#cba36b';
      ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('TO STRIKE', cx, cy + 12);

      // Update & draw sparks
      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
        const sp = sparksRef.current[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) {
          sparksRef.current.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, sp.life / 0.45);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  if (!currentStep) return null;

  return (
    <div className="rounded-xl border border-[#5c3e2c] bg-[#211510] p-5 shadow-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#3a261b] pb-3">
        <div className="flex items-center gap-2.5">
          <Flame className="h-5 w-5 text-amber-400" aria-hidden="true" />
          <div>
            <h3 className="font-display text-lg font-semibold text-[#fff5e8]">
              {currentStep.title}
            </h3>
            <p className="text-xs text-[#bfa78d]">{currentStep.instruction}</p>
          </div>
        </div>
        <div className="font-mono-tabular text-xs font-semibold text-[#f1c47b]">
          Step {stepIdx + 1}/{steps.length} · Check {checkIdx + 1}/{requiredForStep}
        </div>
      </div>

      <div className="flex flex-col items-center gap-4 py-2">
        <canvas
          ref={canvasRef}
          width={300}
          height={300}
          data-testid="skill-check-canvas"
          className="h-[260px] w-[260px] sm:h-[290px] sm:w-[290px]"
        />

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#cdb89f]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#f5c451]" />
            Perfect (+1.5s)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#6ee7b7]" />
            Great
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#10b981]" />
            Good
          </span>
        </div>

        <button
          type="button"
          onClick={handleStrike}
          disabled={disabled}
          data-testid="skill-check-strike-btn"
          className="rounded-lg bg-[#e6a64c] px-6 py-2.5 text-sm font-bold text-[#190f0a] transition-colors hover:bg-[#f0b65e] disabled:opacity-45"
        >
          {disabled ? 'Hidden — Return to Stove' : 'Strike on Gold [Space]'}
        </button>

        {lastFeedback && (
          <div
            data-testid="skill-check-feedback"
            className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
              lastFeedback.grade === 'perfect'
                ? 'border-amber-400/70 bg-amber-950/70 text-amber-200'
                : lastFeedback.grade === 'great' || lastFeedback.grade === 'good'
                  ? 'border-emerald-500/70 bg-emerald-950/70 text-emerald-200'
                  : 'border-red-500/70 bg-red-950/70 text-red-200'
            }`}
          >
            {lastFeedback.grade.toUpperCase()} ({lastFeedback.points} pts)
            {lastFeedback.complication ? ` — ${lastFeedback.complication}` : ''}
          </div>
        )}
      </div>
    </div>
  );
}
