import { useEffect, useState } from 'react';

interface FuturisticAiBackgroundProps {
  isDark: boolean;
}

interface FloatingParticle {
  id: number;
  left: string;
  top: string;
  size: number;
  color: string;
  duration: string;
  delay: string;
}

const PARTICLES: FloatingParticle[] = [
  { id: 1, left: '6%', top: '18%', size: 5, color: '#38bdf8', duration: '15s', delay: '0s' },
  { id: 2, left: '14%', top: '64%', size: 4, color: '#e879f9', duration: '19s', delay: '-4s' },
  { id: 3, left: '24%', top: '32%', size: 6, color: '#2dd4bf', duration: '17s', delay: '-2s' },
  { id: 4, left: '34%', top: '82%', size: 4, color: '#818cf8', duration: '21s', delay: '-7s' },
  { id: 5, left: '46%', top: '14%', size: 5, color: '#f472b6', duration: '16s', delay: '-3s' },
  { id: 6, left: '58%', top: '74%', size: 6, color: '#22d3ee', duration: '20s', delay: '-9s' },
  { id: 7, left: '68%', top: '26%', size: 4, color: '#a78bfa', duration: '18s', delay: '-5s' },
  { id: 8, left: '78%', top: '58%', size: 5, color: '#2dd4bf', duration: '14s', delay: '-1s' },
  { id: 9, left: '86%', top: '16%', size: 6, color: '#f472b6', duration: '22s', delay: '-6s' },
  { id: 10, left: '92%', top: '78%', size: 5, color: '#38bdf8', duration: '17s', delay: '-8s' },
  { id: 11, left: '40%', top: '48%', size: 3, color: '#c084fc', duration: '23s', delay: '-11s' },
  { id: 12, left: '72%', top: '88%', size: 4, color: '#60a5fa', duration: '18s', delay: '-3s' },
  { id: 13, left: '19%', top: '88%', size: 5, color: '#f472b6', duration: '20s', delay: '-10s' },
  { id: 14, left: '83%', top: '38%', size: 3, color: '#22d3ee', duration: '16s', delay: '-4s' },
  { id: 15, left: '52%', top: '36%', size: 4, color: '#a78bfa', duration: '24s', delay: '-12s' },
  { id: 16, left: '9%', top: '42%', size: 4, color: '#2dd4bf', duration: '19s', delay: '-5s' },
];

const EDU_SYMBOLS: Array<{
  text: string;
  left: string;
  top: string;
  rotate: string;
  size: string;
  tint: string;
  delay: string;
}> = [
  { text: 'π', left: '4%', top: '14%', rotate: '-12deg', size: 'text-3xl', tint: 'text-violet-500/18 dark:text-violet-300/16', delay: '0s' },
  { text: 'E = mc²', left: '84%', top: '12%', rotate: '8deg', size: 'text-sm font-mono', tint: 'text-cyan-600/20 dark:text-cyan-300/18', delay: '-3s' },
  { text: '∑', left: '91%', top: '44%', rotate: '-10deg', size: 'text-3xl', tint: 'text-pink-500/18 dark:text-pink-300/15', delay: '-6s' },
  { text: 'H₂O', left: '6%', top: '76%', rotate: '11deg', size: 'text-base font-mono', tint: 'text-teal-600/20 dark:text-teal-300/18', delay: '-2s' },
  { text: '∫ f(x)dx', left: '78%', top: '84%', rotate: '-7deg', size: 'text-sm font-mono', tint: 'text-indigo-600/18 dark:text-indigo-300/16', delay: '-5s' },
  { text: '√x', left: '28%', top: '9%', rotate: '14deg', size: 'text-2xl', tint: 'text-blue-600/16 dark:text-sky-300/14', delay: '-4s' },
  { text: '∞', left: '64%', top: '90%', rotate: '6deg', size: 'text-3xl', tint: 'text-fuchsia-500/18 dark:text-fuchsia-300/15', delay: '-7s' },
  { text: 'a²+b²=c²', left: '16%', top: '90%', rotate: '-6deg', size: 'text-xs font-mono', tint: 'text-purple-600/18 dark:text-purple-300/15', delay: '-1s' },
];

/**
 * Adaptive futuristic AI education ambient background layer.
 * Scales particle count & animation load automatically on mobile / low-core / reduced-motion devices.
 */
export function FuturisticAiBackground({ isDark }: FuturisticAiBackgroundProps) {
  const [liteMode, setLiteMode] = useState(false);

  useEffect(() => {
    const checkPerf = () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const lowCores =
        typeof navigator !== 'undefined' &&
        typeof navigator.hardwareConcurrency === 'number' &&
        navigator.hardwareConcurrency <= 2;
      const narrow = window.innerWidth < 768;
      setLiteMode(Boolean(reduced || lowCores || narrow));
    };
    checkPerf();
    window.addEventListener('resize', checkPerf, { passive: true });
    return () => window.removeEventListener('resize', checkPerf);
  }, []);

  const visibleParticles = liteMode ? PARTICLES.slice(0, 7) : PARTICLES;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden select-none"
    >
      {/* Flowing Vibrant Aurora Orbs (Purple, Electric Blue, Cyan, Pink, Violet, Turquoise) */}
      <div
        className={`sf-aurora-orb sf-aurora-1 absolute -top-28 -left-24 w-[420px] sm:w-[580px] h-[420px] sm:h-[580px] rounded-full ${
          isDark ? 'opacity-38' : 'opacity-28'
        }`}
        style={{
          background:
            'radial-gradient(circle at 35% 35%, rgba(147, 51, 234, 0.72), rgba(79, 70, 229, 0.42) 48%, transparent 72%)',
        }}
      />
      <div
        className={`sf-aurora-orb sf-aurora-2 absolute -top-20 -right-24 w-[380px] sm:w-[540px] h-[380px] sm:h-[540px] rounded-full ${
          isDark ? 'opacity-35' : 'opacity-26'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(6, 182, 212, 0.7), rgba(37, 99, 235, 0.38) 50%, transparent 72%)',
        }}
      />
      <div
        className={`sf-aurora-orb sf-aurora-3 absolute top-[38%] left-[42%] -translate-x-1/2 w-[360px] sm:w-[520px] h-[360px] sm:h-[520px] rounded-full ${
          isDark ? 'opacity-26' : 'opacity-20'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(236, 72, 153, 0.62), rgba(139, 92, 246, 0.34) 48%, transparent 72%)',
        }}
      />
      <div
        className={`sf-aurora-orb sf-aurora-4 absolute -bottom-32 left-[12%] w-[400px] sm:w-[560px] h-[400px] sm:h-[560px] rounded-full ${
          isDark ? 'opacity-30' : 'opacity-24'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(20, 184, 166, 0.65), rgba(56, 189, 248, 0.35) 50%, transparent 72%)',
        }}
      />
      <div
        className={`sf-aurora-orb sf-aurora-2 absolute -bottom-24 -right-20 w-[360px] sm:w-[480px] h-[360px] sm:h-[480px] rounded-full ${
          isDark ? 'opacity-30' : 'opacity-22'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(168, 85, 247, 0.62), rgba(236, 72, 153, 0.32) 52%, transparent 74%)',
        }}
      />

      {/* Animated Flowing Colourful Light Waves (Top & Bottom SVG Ribbons) */}
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className={`sf-wave-slow absolute bottom-0 left-0 w-[115%] h-44 sm:h-56 ${
          isDark ? 'opacity-35' : 'opacity-28'
        }`}
      >
        <defs>
          <linearGradient id="sfWaveGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9333ea" />
            <stop offset="28%" stopColor="#2563eb" />
            <stop offset="56%" stopColor="#06b6d4" />
            <stop offset="80%" stopColor="#14b8a6" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
          <linearGradient id="sfWaveFill1" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity={isDark ? '0.28' : '0.16'} />
            <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0,192 C240,120 480,260 720,180 C960,100 1200,240 1440,160 L1440,320 L0,320 Z"
          fill="url(#sfWaveFill1)"
        />
        <path
          d="M0,192 C240,120 480,260 720,180 C960,100 1200,240 1440,160"
          fill="none"
          stroke="url(#sfWaveGrad1)"
          strokeWidth="2.4"
        />
        <path
          d="M0,235 C280,295 540,145 840,220 C1120,285 1290,175 1440,210"
          fill="none"
          stroke="url(#sfWaveGrad1)"
          strokeWidth="1.4"
          strokeOpacity="0.55"
        />
      </svg>

      {/* Subtle Top Flowing Neon Ribbon */}
      {!liteMode && (
        <svg
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className={`sf-wave-reverse absolute top-10 left-0 w-[112%] h-32 ${
            isDark ? 'opacity-28' : 'opacity-20'
          }`}
        >
          <defs>
            <linearGradient id="sfWaveGradTop" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ec4899" />
              <stop offset="35%" stopColor="#8b5cf6" />
              <stop offset="70%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#2dd4bf" />
            </linearGradient>
          </defs>
          <path
            d="M0,90 C320,20 620,160 960,70 C1180,15 1320,105 1440,65"
            fill="none"
            stroke="url(#sfWaveGradTop)"
            strokeWidth="1.8"
          />
        </svg>
      )}

      {/* Subtle 3D Geometric Wireframe Shapes & Educational Illustrations (edges only) */}
      {!liteMode && (
        <>
          {/* Isometric 3D Cube (Top-Right) */}
          <svg
            viewBox="0 0 120 120"
            className={`sf-geo-float absolute top-24 right-[7%] w-24 h-24 ${
              isDark ? 'opacity-20' : 'opacity-16'
            }`}
          >
            <polygon
              points="60,12 104,36 104,84 60,108 16,84 16,36"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.6"
            />
            <polyline
              points="16,36 60,60 104,36"
              fill="none"
              stroke="#c084fc"
              strokeWidth="1.4"
            />
            <line x1="60" y1="60" x2="60" y2="108" stroke="#f472b6" strokeWidth="1.4" />
          </svg>

          {/* Atom Orbital Science Illustration (Bottom-Left) */}
          <svg
            viewBox="0 0 140 140"
            className={`sf-geo-spin absolute bottom-20 left-[4%] w-28 h-28 ${
              isDark ? 'opacity-18' : 'opacity-14'
            }`}
          >
            <ellipse cx="70" cy="70" rx="52" ry="18" fill="none" stroke="#2dd4bf" strokeWidth="1.5" />
            <ellipse
              cx="70"
              cy="70"
              rx="52"
              ry="18"
              transform="rotate(60 70 70)"
              fill="none"
              stroke="#818cf8"
              strokeWidth="1.5"
            />
            <ellipse
              cx="70"
              cy="70"
              rx="52"
              ry="18"
              transform="rotate(120 70 70)"
              fill="none"
              stroke="#f472b6"
              strokeWidth="1.5"
            />
            <circle cx="70" cy="70" r="5" fill="#38bdf8" />
          </svg>

          {/* Open Book Educational Outline (Bottom-Right) */}
          <svg
            viewBox="0 0 120 80"
            className={`sf-geo-float absolute bottom-28 right-[5%] w-24 h-16 ${
              isDark ? 'opacity-16' : 'opacity-14'
            }`}
            style={{ animationDelay: '-4s' }}
          >
            <path
              d="M60,18 C45,10 22,12 10,20 L10,66 C22,58 45,56 60,64 C75,56 98,58 110,66 L110,20 C98,12 75,10 60,18 Z"
              fill="none"
              stroke="#a855f7"
              strokeWidth="1.6"
            />
            <line x1="60" y1="18" x2="60" y2="64" stroke="#38bdf8" strokeWidth="1.4" />
            <path d="M22,30 C32,26 42,27 50,31" fill="none" stroke="#2dd4bf" strokeWidth="1.2" />
            <path d="M22,42 C32,38 42,39 50,43" fill="none" stroke="#2dd4bf" strokeWidth="1.2" />
            <path d="M98,30 C88,26 78,27 70,31" fill="none" stroke="#f472b6" strokeWidth="1.2" />
            <path d="M98,42 C88,38 78,39 70,43" fill="none" stroke="#f472b6" strokeWidth="1.2" />
          </svg>

          {/* Floating Hexagon Lattice (Mid-Left) */}
          <svg
            viewBox="0 0 100 100"
            className={`sf-geo-float absolute top-[44%] left-[2.5%] w-16 h-16 ${
              isDark ? 'opacity-16' : 'opacity-12'
            }`}
            style={{ animationDelay: '-6s' }}
          >
            <polygon
              points="50,8 88,29 88,71 50,92 12,71 12,29"
              fill="none"
              stroke="#ec4899"
              strokeWidth="1.8"
            />
            <polygon
              points="50,24 72,37 72,63 50,76 28,63 28,37"
              fill="none"
              stroke="#06b6d4"
              strokeWidth="1.2"
            />
          </svg>
        </>
      )}

      {/* Subtle Floating Math & Science Symbols */}
      {!liteMode &&
        EDU_SYMBOLS.map((sym) => (
          <span
            key={sym.text}
            className={`sf-geo-float absolute font-bold tracking-tight ${sym.size} ${sym.tint}`}
            style={{
              left: sym.left,
              top: sym.top,
              transform: `rotate(${sym.rotate})`,
              animationDelay: sym.delay,
            }}
          >
            {sym.text}
          </span>
        ))}

      {/* Luminous Floating Particles */}
      {visibleParticles.map((p) => (
        <span
          key={p.id}
          className="sf-particle absolute rounded-full"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            opacity: isDark ? 0.42 : 0.34,
            boxShadow: isDark ? `0 0 ${p.size * 3}px ${p.color}` : `0 0 ${p.size * 2}px ${p.color}`,
            animationDuration: p.duration,
            animationDelay: p.delay,
          }}
        />
      ))}
    </div>
  );
}
