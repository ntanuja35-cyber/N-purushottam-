import { useEffect, useRef } from 'react';

export type CursorEffectMode =
  | 'pixel-trail'
  | 'squared'
  | 'sparkles'
  | 'ring'
  | 'spotlight'
  | 'crosshair'
  | 'minimal';

export const CURSOR_EFFECT_OPTIONS: Array<{ id: CursorEffectMode; label: string }> = [
  { id: 'pixel-trail', label: 'Dark Blue Pixel Trail' },
  { id: 'squared', label: 'Blue Squared' },
  { id: 'sparkles', label: 'Blue Sparkles' },
  { id: 'ring', label: 'Blue Halo Ring' },
  { id: 'spotlight', label: 'Blue Spotlight' },
  { id: 'crosshair', label: 'Blue Target Box' },
  { id: 'minimal', label: 'Dark Blue Pointer Only' },
];

const TRAIL_COUNT = 12;
const MAX_PIXEL_PARTICLES = 320;

const LIGHT_PIXEL_PALETTE = ['#0f172a', '#172554', '#1e3a8a', '#1e40af', '#1d4ed8', '#2563eb', '#38bdf8'];
const DARK_PIXEL_PALETTE = ['#020617', '#0f172a', '#172554', '#1e3a8a', '#1e40af', '#2563eb', '#38bdf8'];

interface BlueCursorEffectProps {
  mode: CursorEffectMode;
}

interface CanvasPixel {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  edgeColor: string | null;
}

export function BlueCursorEffect({ mode }: BlueCursorEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const trailRefs = useRef<Array<HTMLDivElement | null>>([]);
  const clickPulseRef = useRef<HTMLDivElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  // Hide the mouse arrow on desktop whenever a custom cursor effect is active
  useEffect(() => {
    if (mode === 'minimal') {
      delete document.documentElement.dataset.cursorHide;
      return;
    }
    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (finePointer.matches && !reducedMotion.matches) {
      document.documentElement.dataset.cursorHide = 'true';
    } else {
      delete document.documentElement.dataset.cursorHide;
    }
    return () => {
      delete document.documentElement.dataset.cursorHide;
    };
  }, [mode]);

  // Super awesome dense square pixel trail renderer
  useEffect(() => {
    if (mode !== 'pixel-trail') return;

    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const particles: CanvasPixel[] = [];
    let pointerX = -200;
    let pointerY = -200;
    let pointerVisible = false;
    let pointerInteractive = false;
    let pointerPressed = false;
    let lastX: number | null = null;
    let lastY: number | null = null;
    let frameId = 0;
    let lastTime = performance.now();

    const pushPixel = (
      rawX: number,
      rawY: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      accentSpark = false
    ) => {
      if (particles.length >= MAX_PIXEL_PARTICLES) {
        particles.shift();
      }
      const isDark = document.documentElement.classList.contains('dark');
      const palette = isDark ? DARK_PIXEL_PALETTE : LIGHT_PIXEL_PALETTE;
      const color = accentSpark
        ? isDark
          ? '#38bdf8'
          : '#1d4ed8'
        : palette[Math.floor(Math.random() * palette.length)];

      const edgeColor = isDark ? '#38bdf8' : '#1e40af';

      // Snap origin to crisp 4px pixel grid
      const snappedX = Math.round(rawX / 4) * 4;
      const snappedY = Math.round(rawY / 4) * 4;

      particles.push({
        x: snappedX,
        y: snappedY,
        vx,
        vy,
        size,
        life: maxLife,
        maxLife,
        color,
        edgeColor,
      });
    };

    const drawPointerPixel = () => {
      if (!pointerVisible) return;
      const isDark = document.documentElement.classList.contains('dark');
      const size = pointerPressed ? 6 : pointerInteractive ? 10 : 8;
      const px = Math.round(pointerX) - size / 2;
      const py = Math.round(pointerY) - size / 2;

      ctx.globalAlpha = 1;
      ctx.fillStyle = isDark ? '#38bdf8' : '#1d4ed8';
      ctx.fillRect(px, py, size, size);

      ctx.strokeStyle = isDark ? '#ffffff' : '#0f172a';
      ctx.lineWidth = 1;
      ctx.strokeRect(px - 0.5, py - 0.5, size + 1, size + 1);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.vx *= 0.92;
        p.vy = p.vy * 0.92 + 0.02;

        const progress = p.life / p.maxLife;
        const drawSize = Math.max(3, Math.round((p.size * (0.4 + 0.6 * progress)) / 2) * 2);
        const px = Math.round(p.x / 2) * 2 - drawSize / 2;
        const py = Math.round(p.y / 2) * 2 - drawSize / 2;

        ctx.globalAlpha = Math.min(0.98, progress * 1.2);
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, drawSize, drawSize);

        if (p.edgeColor && drawSize >= 4) {
          ctx.strokeStyle = p.edgeColor;
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, drawSize - 1, drawSize - 1);
        }
      }

      drawPointerPixel();
      ctx.globalAlpha = 1;

      if (particles.length > 0) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        frameId = 0;
      }
    };

    const ensureLoop = () => {
      if (!frameId) {
        lastTime = performance.now();
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const handleMove = (e: MouseEvent) => {
      const x = e.clientX;
      const y = e.clientY;
      pointerX = x;
      pointerY = y;
      pointerVisible = true;

      const target = e.target as HTMLElement | null;
      pointerInteractive = Boolean(
        target?.closest('a, button, [role="button"], [role="tab"], select, summary')
      );

      if (lastX === null || lastY === null) {
        lastX = x;
        lastY = y;
      }

      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.hypot(dx, dy);

      // Spawn many following squares along path
      const steps = Math.max(1, Math.min(24, Math.floor(dist / 4)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const baseX = lastX + dx * t;
        const baseY = lastY + dy * t;

        pushPixel(
          baseX + (Math.random() - 0.5) * 8,
          baseY + (Math.random() - 0.5) * 8,
          -dx * 0.02 + (Math.random() - 0.5) * 0.4,
          -dy * 0.02 + (Math.random() - 0.5) * 0.4,
          6 + Math.floor(Math.random() * 4),
          0.4 + Math.random() * 0.25,
          pointerInteractive
        );

        if (Math.random() > 0.3) {
          pushPixel(
            baseX + (Math.random() - 0.5) * 18,
            baseY + (Math.random() - 0.5) * 18,
            (Math.random() - 0.5) * 0.8,
            0.2 + Math.random() * 0.6,
            4,
            0.45 + Math.random() * 0.2,
            false
          );
        }
      }

      lastX = x;
      lastY = y;
      ensureLoop();
    };

    const handleDown = (e: MouseEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerPressed = true;

      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16;
        const speed = 1.5 + Math.random() * 2.5;
        pushPixel(
          e.clientX,
          e.clientY,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          6,
          0.5 + Math.random() * 0.2,
          true
        );
      }
      ensureLoop();
    };

    const handleUp = () => {
      pointerPressed = false;
      ensureLoop();
    };

    const handleLeave = () => {
      pointerVisible = false;
      lastX = null;
      lastY = null;
      ensureLoop();
    };

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleDown, { passive: true });
    window.addEventListener('mouseup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [mode]);

  // DOM follower modes
  useEffect(() => {
    if (mode === 'minimal' || mode === 'pixel-trail') return;

    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) {
      return;
    }

    const mainEl = mainRef.current;
    const dotEl = dotRef.current;
    const pulseEl = clickPulseRef.current;
    const spotEl = spotlightRef.current;
    if (!mainEl) return;

    let mouseX = -200;
    let mouseY = -200;
    let mainX = -200;
    let mainY = -200;
    let scale = 1;
    let rotateDeg = 0;
    let visible = false;
    let frameId = 0;

    const trailPositions = Array.from({ length: TRAIL_COUNT }, () => ({
      x: -200,
      y: -200,
    }));

    const updateFrame = () => {
      mainX += (mouseX - mainX) * 0.3;
      mainY += (mouseY - mainY) * 0.3;

      if (dotEl) {
        dotEl.style.transform = `translate3d(${mouseX - 4}px, ${mouseY - 4}px, 0)`;
        dotEl.style.opacity = visible ? '1' : '0';
      }

      if (mode === 'spotlight' && spotEl) {
        spotEl.style.transform = `translate3d(${mainX - 110}px, ${mainY - 110}px, 0)`;
        spotEl.style.opacity = visible ? '1' : '0';
      }

      const half = mode === 'ring' ? 14 : mode === 'spotlight' ? 5 : 13;
      const rot =
        mode === 'squared'
          ? rotateDeg
          : mode === 'crosshair'
          ? rotateDeg === 45
            ? 90
            : 0
          : 0;

      mainEl.style.transform = `translate3d(${mainX - half}px, ${mainY - half}px, 0) rotate(${rot}deg) scale(${scale})`;
      mainEl.style.opacity = visible ? '1' : '0';

      if (mode === 'squared' || mode === 'sparkles') {
        let leadX = mainX;
        let leadY = mainY;
        for (let i = 0; i < TRAIL_COUNT; i++) {
          const pt = trailPositions[i];
          const ease = Math.max(0.16, 0.38 - i * 0.022);
          pt.x += (leadX - pt.x) * ease;
          pt.y += (leadY - pt.y) * ease;
          leadX = pt.x;
          leadY = pt.y;

          const el = trailRefs.current[i];
          if (el) {
            const tScale = Math.max(0.25, 0.92 - i * 0.06);
            const tOpacity = visible ? Math.max(0.1, 0.7 - i * 0.045) : 0;
            const sparkleOffset =
              mode === 'sparkles' ? Math.sin(Date.now() * 0.009 + i * 1.2) * 8 : 0;
            el.style.transform = `translate3d(${pt.x - 6 + sparkleOffset}px, ${pt.y - 6 - sparkleOffset}px, 0) rotate(${
              mode === 'squared' ? rot * 0.5 + i * 12 : i * 28
            }deg) scale(${tScale})`;
            el.style.opacity = String(tOpacity);
          }
        }
      }

      frameId = window.requestAnimationFrame(updateFrame);
    };

    const handleMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        mainX = mouseX;
        mainY = mouseY;
        for (let i = 0; i < TRAIL_COUNT; i++) {
          trailPositions[i].x = mouseX;
          trailPositions[i].y = mouseY;
        }
        visible = true;
      }

      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest('a, button, [role="button"], [role="tab"], select, summary')
      );
      scale = isInteractive ? (mode === 'spotlight' ? 1.6 : 1.3) : 1;
      rotateDeg = isInteractive ? 45 : 0;
    };

    const handleDown = (e: MouseEvent) => {
      scale = 0.75;
      if (pulseEl) {
        pulseEl.style.transition = 'none';
        const isSquarePulse = mode === 'squared' || mode === 'crosshair';
        pulseEl.style.transform = `translate3d(${e.clientX - 16}px, ${e.clientY - 16}px, 0) scale(0.5) rotate(0deg)`;
        pulseEl.style.opacity = '0.95';
        void pulseEl.offsetWidth;
        pulseEl.style.transition =
          'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease-out';
        pulseEl.style.transform = `translate3d(${e.clientX - 16}px, ${e.clientY - 16}px, 0) scale(2) rotate(${
          isSquarePulse ? 45 : 0
        }deg)`;
        pulseEl.style.opacity = '0';
      }
    };

    const handleUp = () => {
      scale = 1;
    };

    const handleLeave = () => {
      visible = false;
    };

    frameId = window.requestAnimationFrame(updateFrame);
    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleDown, { passive: true });
    window.addEventListener('mouseup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [mode]);

  if (mode === 'minimal') {
    return null;
  }

  if (mode === 'pixel-trail') {
    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9998] hidden md:block"
      />
    );
  }

  const isSquareMode = mode === 'squared' || mode === 'crosshair';

  return (
    <>
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9999] hidden md:block w-2 h-2 rounded-[2px] bg-blue-600 dark:bg-sky-400 ring-2 ring-white dark:ring-slate-950 opacity-0 will-change-transform"
      />

      {mode === 'spotlight' && (
        <div
          ref={spotlightRef}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-[9995] hidden md:block w-[240px] h-[240px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.3)_0%,rgba(30,58,138,0.12)_45%,transparent_75%)] dark:bg-[radial-gradient(circle,rgba(56,189,248,0.28)_0%,rgba(30,58,138,0.12)_45%,transparent_75%)] opacity-0 transition-opacity duration-150 will-change-transform"
        />
      )}

      {(mode === 'squared' || mode === 'sparkles') &&
        Array.from({ length: TRAIL_COUNT }, (_, idx) => (
          <div
            key={idx}
            ref={(el) => {
              trailRefs.current[idx] = el;
            }}
            aria-hidden="true"
            className={
              mode === 'squared'
                ? 'pointer-events-none fixed top-0 left-0 z-[9996] hidden md:block w-3.5 h-3.5 rounded-[3px] border border-blue-600/85 dark:border-sky-400/90 bg-blue-600/40 dark:bg-sky-500/30 opacity-0 will-change-transform'
                : 'pointer-events-none fixed top-0 left-0 z-[9996] hidden md:block w-3.5 h-3.5 rounded-full bg-blue-600/85 dark:bg-sky-400/90 shadow-[0_0_10px_rgba(37,99,235,0.7)] opacity-0 will-change-transform'
            }
          />
        ))}

      <div
        ref={clickPulseRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-[9997] hidden md:block w-9 h-9 border-2 border-blue-600 dark:border-sky-400 opacity-0 will-change-transform ${
          isSquareMode ? 'rounded-[4px]' : 'rounded-full'
        }`}
      />

      {mode === 'crosshair' ? (
        <div
          ref={mainRef}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-[9998] hidden md:block w-[30px] h-[30px] opacity-0 transition-opacity duration-150 will-change-transform"
        >
          <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-blue-600 dark:border-sky-400" />
          <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-blue-600 dark:border-sky-400" />
          <span className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 border-blue-600 dark:border-sky-400" />
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-blue-600 dark:border-sky-400" />
        </div>
      ) : (
        <div
          ref={mainRef}
          aria-hidden="true"
          className={
            mode === 'squared'
              ? 'pointer-events-none fixed top-0 left-0 z-[9998] hidden md:block w-[30px] h-[30px] rounded-[4px] border-2 border-blue-600 dark:border-sky-400 bg-blue-600/20 dark:bg-sky-400/15 shadow-[0_0_16px_rgba(37,99,235,0.4)] opacity-0 transition-opacity duration-150 will-change-transform'
              : mode === 'sparkles'
              ? 'pointer-events-none fixed top-0 left-0 z-[9998] hidden md:block w-7 h-7 rounded-full border-2 border-blue-600 dark:border-sky-400 shadow-[0_0_16px_rgba(37,99,235,0.5)] opacity-0 transition-opacity duration-150 will-change-transform'
              : mode === 'spotlight'
              ? 'pointer-events-none fixed top-0 left-0 z-[9998] hidden md:block w-3 h-3 rounded-full bg-blue-600 dark:bg-sky-400 shadow-[0_0_12px_rgba(37,99,235,0.7)] opacity-0 transition-opacity duration-150 will-change-transform'
              : 'pointer-events-none fixed top-0 left-0 z-[9998] hidden md:block w-8 h-8 rounded-full border-2 border-blue-600/80 dark:border-sky-400/80 bg-blue-600/15 dark:bg-sky-400/15 shadow-[0_0_14px_rgba(37,99,235,0.35)] opacity-0 transition-opacity duration-150 will-change-transform'
          }
        />
      )}
    </>
  );
}
