import { useEffect, useState } from 'react';
import { TeacherCompanion } from '../data/studioProfiles';

export type AvatarExpression =
  | 'encouraging'
  | 'explaining'
  | 'thinking'
  | 'celebrating';

interface AnimatedTeacherAvatarProps {
  companion: TeacherCompanion;
  expression?: AvatarExpression;
  speaking?: boolean;
  paused?: boolean;
  mouthPulse?: number;
  size?: 'sm' | 'md' | 'lg';
  captionText?: string;
  showAccessibleLabel?: boolean;
}

export function AnimatedTeacherAvatar({
  companion,
  expression = 'encouraging',
  speaking = false,
  paused = false,
  mouthPulse = 0,
  size = 'lg',
  captionText,
  showAccessibleLabel = true,
}: AnimatedTeacherAvatarProps) {
  const [mouthFrame, setMouthFrame] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);
  const [gesturePhase, setGesturePhase] = useState(0);

  // Real-time lip-sync cadence when speaking
  useEffect(() => {
    if (!speaking || paused) {
      setMouthFrame(0);
      return;
    }
    const id = window.setInterval(() => {
      setMouthFrame((prev) => (prev + 1 + (mouthPulse % 2)) % 4);
      setGesturePhase((prev) => (prev + 1) % 6);
    }, 135);
    return () => window.clearInterval(id);
  }, [speaking, paused, mouthPulse]);

  // Subtle natural eye blink
  useEffect(() => {
    let blinkTimeout: number | null = null;
    const id = window.setInterval(() => {
      setIsBlinking(true);
      blinkTimeout = window.setTimeout(() => setIsBlinking(false), 140);
    }, 3800);
    return () => {
      window.clearInterval(id);
      if (blinkTimeout !== null) window.clearTimeout(blinkTimeout);
    };
  }, []);

  const dimClass =
    size === 'sm'
      ? 'w-14 h-14'
      : size === 'md'
      ? 'w-24 h-24'
      : 'w-32 h-32 sm:w-36 sm:h-36';

  const statusText =
    speaking && !paused
      ? `${companion.name} is speaking (${expression})`
      : paused
      ? `${companion.name} paused`
      : expression === 'thinking'
      ? `${companion.name} is thinking`
      : expression === 'celebrating'
      ? `${companion.name} is cheering you on`
      : `${companion.name} ready to teach`;

  const eyebrowOffset =
    expression === 'thinking' ? -1.8 : expression === 'celebrating' ? -2.2 : expression === 'explaining' ? -0.9 : 0;

  const armRotate =
    speaking && !paused
      ? gesturePhase % 2 === 0
        ? -14
        : -4
      : expression === 'celebrating'
      ? -24
      : expression === 'thinking'
      ? -8
      : 0;

  // Mouth path / lip-sync shapes
  const renderMouth = () => {
    if (speaking && !paused) {
      if (mouthFrame === 1) {
        return <ellipse cx="50" cy="48.5" rx="4.4" ry="2.2" fill="#7f1d1d" />;
      }
      if (mouthFrame === 2) {
        return (
          <g>
            <ellipse cx="50" cy="48.8" rx="5.2" ry="3.8" fill="#7f1d1d" />
            <ellipse cx="50" cy="50.8" rx="3.1" ry="1.3" fill="#fca5a5" />
          </g>
        );
      }
      if (mouthFrame === 3) {
        return <ellipse cx="50" cy="48.4" rx="3.0" ry="3.2" fill="#7f1d1d" />;
      }
      return (
        <path
          d="M44.5 47.6 Q50 51.4 55.5 47.6"
          fill="none"
          stroke="#7f1d1d"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      );
    }

    if (expression === 'thinking') {
      return (
        <path
          d="M46 48.5 Q50 47.2 54.5 48.2"
          fill="none"
          stroke="#7f1d1d"
          strokeWidth="2"
          strokeLinecap="round"
        />
      );
    }
    if (expression === 'celebrating') {
      return (
        <path
          d="M43 46.5 Q50 54.5 57 46.5 Z"
          fill="#7f1d1d"
          stroke="#7f1d1d"
          strokeWidth="1"
        />
      );
    }
    return (
      <path
        d="M44 47.2 Q50 52 56 47.2"
        fill="none"
        stroke="#7f1d1d"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    );
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        role="img"
        aria-label={statusText}
        className={`relative ${dimClass} rounded-3xl overflow-hidden shrink-0 border-2 border-white dark:border-slate-700 shadow-lg bg-gradient-to-br ${companion.gradient} flex items-center justify-center transition-all ${
          speaking && !paused ? 'ring-4 ring-indigo-400/50 scale-[1.02]' : ''
        }`}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          {/* Subtle classroom halo */}
          <circle
            cx="50"
            cy="42"
            r="34"
            fill="#ffffff"
            fillOpacity={speaking && !paused ? '0.18' : '0.1'}
          />

          {/* Shoulders / Shirt */}
          <path
            d="M14 100 C18 72 32 65 50 65 C68 65 82 72 86 100 Z"
            fill={companion.shirtColor}
          />
          {/* Lab / Academic Blazer Collar */}
          <path
            d="M33 66 L50 82 L67 66 L74 100 L26 100 Z"
            fill="#ffffff"
            fillOpacity="0.95"
          />
          <path d="M43 68 L50 82 L57 68 Z" fill={companion.shirtColor} />

          {/* Animated Teaching Hand + Pointer */}
          <g
            transform={`translate(76 80) rotate(${armRotate})`}
            style={{ transition: 'transform 130ms ease-out' }}
          >
            <rect x="-4" y="-12" width="8" height="22" rx="4" fill="#ffffff" fillOpacity="0.95" />
            <circle cx="0" cy="-14" r="4.8" fill={companion.skinTone} />
            {(speaking || expression === 'explaining') && (
              <line
                x1="2"
                y1="-16"
                x2="13"
                y2="-33"
                stroke="#f59e0b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            )}
          </g>

          {/* Back Hair for girl characters */}
          {companion.gender === 'girl' && (
            <ellipse cx="50" cy="43" rx="25" ry="27" fill={companion.hairColor} />
          )}

          {/* Neck */}
          <rect x="44" y="55" width="12" height="12" rx="5" fill={companion.skinTone} />

          {/* Head */}
          <ellipse cx="50" cy="39" rx="19" ry="21.5" fill={companion.skinTone} />

          {/* Soft cheeks */}
          <ellipse cx="38" cy="44" rx="3.2" ry="1.8" fill="#fb7185" fillOpacity="0.24" />
          <ellipse cx="62" cy="44" rx="3.2" ry="1.8" fill="#fb7185" fillOpacity="0.24" />

          {/* Front Hair */}
          {companion.gender === 'boy' ? (
            <path
              d="M30 36 C30 19 41 14 51 14 C62 14 70 20 70 35 C65 28 57 25 50 25 C41 25 35 29 30 36 Z"
              fill={companion.hairColor}
            />
          ) : (
            <path
              d="M29 38 C29 18 40 13 50 13 C61 13 71 19 71 38 C65 28 57 24 50 24 C42 24 35 28 29 38 Z"
              fill={companion.hairColor}
            />
          )}

          {/* Eyebrows */}
          <path
            d={`M38 ${32 + eyebrowOffset} Q43 ${30 + eyebrowOffset} 47 ${32 + eyebrowOffset}`}
            fill="none"
            stroke={companion.hairColor}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d={`M53 ${32 + eyebrowOffset} Q57 ${30 + eyebrowOffset} 62 ${32 + eyebrowOffset}`}
            fill="none"
            stroke={companion.hairColor}
            strokeWidth="1.9"
            strokeLinecap="round"
          />

          {/* Eyes */}
          {isBlinking ? (
            <>
              <line x1="39.5" y1="38" x2="45.5" y2="38" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
              <line x1="54.5" y1="38" x2="60.5" y2="38" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="42.5" cy="38" r="2.4" fill="#0f172a" />
              <circle cx="57.5" cy="38" r="2.4" fill="#0f172a" />
              <circle cx="43.3" cy="37.1" r="0.8" fill="#ffffff" />
              <circle cx="58.3" cy="37.1" r="0.8" fill="#ffffff" />
            </>
          )}

          {/* Subtle Glasses for Kabir / Diya style variety */}
          {companion.glasses && (
            <g fill="none" stroke="#1e293b" strokeWidth="1.3">
              <rect x="36.5" y="34" width="12" height="8" rx="3" />
              <rect x="51.5" y="34" width="12" height="8" rx="3" />
              <line x1="48.5" y1="38" x2="51.5" y2="38" />
            </g>
          )}

          {/* Lip-synced Mouth */}
          {renderMouth()}

          {/* Thinking sparkle */}
          {expression === 'thinking' && (
            <g fill="#fef08a">
              <circle cx="80" cy="22" r="2.5" />
              <circle cx="85" cy="14" r="3.6" />
            </g>
          )}
        </svg>

        {/* Live speaking wave pill */}
        {speaking && !paused && (
          <div
            aria-hidden="true"
            className="absolute bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-slate-950/75 text-white flex items-center gap-0.5"
          >
            {[0, 1, 2, 3].map((b) => (
              <span
                key={b}
                className="w-0.5 rounded-full bg-emerald-400 transition-all duration-100"
                style={{
                  height: `${4 + ((mouthFrame + b) % 4) * 3}px`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {showAccessibleLabel && (
        <div className="text-center max-w-[210px]">
          <p className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
            {companion.name}
          </p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
            {speaking && !paused
              ? 'Speaking aloud'
              : paused
              ? 'Voice paused'
              : companion.role}
          </p>
          {captionText && (
            <p className="sr-only" aria-live="polite">
              {captionText}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
