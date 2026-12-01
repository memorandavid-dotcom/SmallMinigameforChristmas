import { useEffect, useRef } from 'react';
import type { SantaAlertState } from '../game/types';

interface SnowCanvasProps {
  alertState: SantaAlertState;
  reducedMotion: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

export function SnowCanvas({ alertState, reducedMotion }: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const alertRef = useRef<SantaAlertState>(alertState);
  alertRef.current = alertState;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const count = reducedMotion ? 18 : 56;
    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.2 + Math.random() * 2.4,
      vx: -0.35 + Math.random() * 0.7,
      vy: 0.45 + Math.random() * 1.1,
      alpha: 0.22 + Math.random() * 0.48,
    }));

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const alert = alertRef.current;
      const stormFactor =
        alert === 'DOOR_CHECK'
          ? 2.6
          : alert === 'WARNING'
            ? 2.0
            : alert === 'APPROACHING'
              ? 1.4
              : 1.0;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!reducedMotion) {
          f.x += (f.vx * stormFactor - (stormFactor > 1.3 ? 0.6 : 0)) * dt * 60;
          f.y += f.vy * stormFactor * dt * 60;
          if (f.y > canvas.height + 6) {
            f.y = -6;
            f.x = Math.random() * canvas.width;
          }
          if (f.x < -6) f.x = canvas.width + 6;
          if (f.x > canvas.width + 6) f.x = -6;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(244, 248, 255, ${f.alpha})`;
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full"
    />
  );
}
