import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Subtitles, Volume2, VolumeX } from 'lucide-react';
import { TEACHER_COMPANIONS, TeacherCompanion } from '../data/studioProfiles';
import {
  CartoonTeacherCharacter,
  getCartoonCharacterById,
  getSelectedCartoonCharacterId,
  setSelectedCartoonCharacterId,
  subscribeCartoonCharacterChange,
} from '../data/cartoonCharacters';
import { CartoonCharacterAvatar } from './CartoonCharacterAvatar';
import { CartoonCharacterPicker } from './CartoonCharacterPicker';

export type AvatarExpression = 'neutral' | 'happy' | 'explaining' | 'thinking';

interface AnimatedTeacherStageProps {
  companion: TeacherCompanion;
  expression?: AvatarExpression;
  speaking: boolean;
  paused: boolean;
  captionText: string;
  hasAudioScript: boolean;
  accentHex?: string;
  onSelectCompanion: (id: TeacherCompanion['id']) => void;
  onPlayOrResume: () => void;
  onPause: () => void;
  onReplay: () => void;
  onStop: () => void;
}

export function AnimatedTeacherStage({
  companion,
  expression = 'neutral',
  speaking,
  paused,
  captionText,
  hasAudioScript,
  accentHex = '#4338ca',
  onSelectCompanion,
  onPlayOrResume,
  onPause,
  onReplay,
  onStop,
}: AnimatedTeacherStageProps) {
  const [mouthFrame, setMouthFrame] = useState(0);
  const [blinking, setBlinking] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [gestureTick, setGestureTick] = useState(0);
  const [cartoonChar, setCartoonChar] = useState<CartoonTeacherCharacter>(() =>
    getCartoonCharacterById(getSelectedCartoonCharacterId())
  );

  useEffect(() => {
    return subscribeCartoonCharacterChange((next) => setCartoonChar(next));
  }, []);

  // Lip-sync viseme loop while actively speaking
  useEffect(() => {
    if (!speaking || paused) {
      setMouthFrame(0);
      return;
    }
    const id = window.setInterval(() => {
      setMouthFrame((prev) => (prev + 1) % 4);
      setGestureTick((prev) => (prev + 1) % 8);
    }, 150);
    return () => window.clearInterval(id);
  }, [speaking, paused]);

  // Natural eye blink every few seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 140);
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  const headTilt =
    expression === 'thinking'
      ? -4
      : speaking && !paused
      ? gestureTick % 4 === 0
        ? 2.2
        : gestureTick % 4 === 2
        ? -2.2
        : 0
      : 0;

  const handLift =
    speaking && !paused ? (gestureTick % 2 === 0 ? -5 : -2) : expression === 'explaining' ? -3 : 0;

  const renderMouth = () => {
    if (speaking && !paused) {
      if (mouthFrame === 0) {
        return <ellipse cx="60" cy="62" rx="4.2" ry="1.8" fill="#7f1d1d" />;
      }
      if (mouthFrame === 1) {
        return (
          <g>
            <ellipse cx="60" cy="62.5" rx="5.2" ry="3.8" fill="#7f1d1d" />
            <rect x="56.5" y="59.4" width="7" height="1.5" rx="0.7" fill="#ffffff" />
          </g>
        );
      }
      if (mouthFrame === 2) {
        return <ellipse cx="60" cy="62.2" rx="3.4" ry="4.4" fill="#7f1d1d" />;
      }
      return (
        <g>
          <path d="M54 61 Q60 67.5 66 61 Z" fill="#7f1d1d" />
          <path d="M55.5 61.4 Q60 63 64.5 61.4" stroke="#ffffff" strokeWidth="1.2" fill="none" />
        </g>
      );
    }
    if (expression === 'thinking') {
      return (
        <path
          d="M55 62.5 Q60 61 65 62.5"
          stroke="#7f1d1d"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    if (expression === 'happy') {
      return (
        <path
          d="M53 60.5 Q60 67.5 67 60.5"
          stroke="#7f1d1d"
          strokeWidth="2.3"
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    return (
      <path
        d="M54 61 Q60 65.5 66 61"
        stroke="#7f1d1d"
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white p-4 space-y-3 shadow-sm">
      <div className="flex flex-col sm:flex-row items-center gap-4">
        {/* Animated Character Stage */}
        <div
          role="img"
          aria-label={`Animated AI teacher avatar ${companion.name}, ${
            speaking && !paused
              ? 'currently speaking and gesturing'
              : expression === 'thinking'
              ? 'thinking about your question'
              : 'ready to teach'
          }`}
          className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden shrink-0 border-2 border-white/20 bg-gradient-to-br ${companion.gradient} shadow-lg flex items-center justify-center`}
        >
          <svg viewBox="0 0 120 120" className="w-full h-full">
            {/* Subtle classroom halo */}
            <circle
              cx="60"
              cy="52"
              r={speaking && !paused ? 44 : 38}
              fill="#ffffff"
              fillOpacity={speaking && !paused ? 0.14 : 0.08}
            />

            {/* Shoulders & Lab Coat */}
            <path
              d="M18 120 C21 86 38 78 60 78 C82 78 99 86 102 120 Z"
              fill={companion.shirtColor}
            />
            <path
              d="M40 79 L60 99 L80 79 L88 120 L32 120 Z"
              fill="#ffffff"
              fillOpacity="0.95"
            />
            <path d="M52 82 L60 99 L68 82 Z" fill={companion.shirtColor} />

            {/* Animated Teaching Hand Gesture */}
            <g transform={`translate(0, ${handLift})`}>
              <circle cx="92" cy="96" r="6.5" fill={companion.skinTone} />
              <rect
                x="89"
                y="84"
                width="3"
                height="10"
                rx="1.5"
                fill={companion.skinTone}
                transform="rotate(14 90 90)"
              />
            </g>

            {/* Head Group with gentle tilt */}
            <g transform={`rotate(${headTilt} 60 56)`}>
              {companion.gender === 'girl' && (
                <ellipse cx="60" cy="54" rx="31" ry="34" fill={companion.hairColor} />
              )}

              {/* Neck */}
              <rect x="52" y="68" width="16" height="15" rx="6" fill={companion.skinTone} />

              {/* Face */}
              <ellipse cx="60" cy="50" rx="22" ry="25" fill={companion.skinTone} />

              {/* Soft cheek glow */}
              <ellipse cx="47" cy="56" rx="4" ry="2.2" fill="#f43f5e" fillOpacity="0.18" />
              <ellipse cx="73" cy="56" rx="4" ry="2.2" fill="#f43f5e" fillOpacity="0.18" />

              {/* Front Hair */}
              {companion.gender === 'boy' ? (
                <path
                  d="M36 47 C36 25 49 20 62 20 C75 20 84 28 84 46 C77 36 69 33 60 33 C50 33 42 38 36 47 Z"
                  fill={companion.hairColor}
                />
              ) : (
                <path
                  d="M35 48 C35 24 48 18 60 18 C73 18 85 25 85 48 C77 36 69 32 60 32 C51 32 42 36 35 48 Z"
                  fill={companion.hairColor}
                />
              )}

              {/* Expressive Eyebrows */}
              <path
                d={
                  expression === 'thinking'
                    ? 'M46 42 Q51 40 56 42'
                    : expression === 'explaining' || (speaking && !paused)
                    ? 'M46 41 Q51 38 56 41'
                    : 'M46 42.5 Q51 41 56 42.5'
                }
                stroke={companion.hairColor}
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={
                  expression === 'thinking'
                    ? 'M64 40 Q69 37 74 40'
                    : expression === 'explaining' || (speaking && !paused)
                    ? 'M64 41 Q69 38 74 41'
                    : 'M64 42.5 Q69 41 74 42.5'
                }
                stroke={companion.hairColor}
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />

              {/* Eyes with Blinking */}
              {blinking ? (
                <>
                  <line x1="48" y1="49" x2="55" y2="49" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="65" y1="49" x2="72" y2="49" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="51.5" cy="49" r="2.9" fill="#0f172a" />
                  <circle cx="68.5" cy="49" r="2.9" fill="#0f172a" />
                  <circle cx="52.4" cy="48" r="0.9" fill="#ffffff" />
                  <circle cx="69.4" cy="48" r="0.9" fill="#ffffff" />
                </>
              )}

              {/* Glasses */}
              {companion.glasses && (
                <g stroke="#0f172a" strokeWidth="1.9" fill="none">
                  <rect x="44" y="43.5" width="14.5" height="10.5" rx="3.5" />
                  <rect x="61.5" y="43.5" width="14.5" height="10.5" rx="3.5" />
                  <line x1="58.5" y1="49" x2="61.5" y2="49" />
                </g>
              )}

              {/* Animated Lip-Sync Mouth */}
              {renderMouth()}
            </g>
          </svg>

          {speaking && !paused && (
            <div className="absolute bottom-1.5 inset-x-0 flex items-center justify-center gap-0.5 pointer-events-none">
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-white/90 transition-all duration-100"
                  style={{
                    height: `${4 + ((mouthFrame + i * 2) % 4) * 3}px`,
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Animated Cartoon Character Co-Teacher Stage */}
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <CartoonCharacterAvatar
            character={cartoonChar}
            mode="full"
            size="xl"
            speaking={speaking && !paused}
          />
          <span className="text-[10px] font-bold text-amber-300">
            {cartoonChar.name}
          </span>
        </div>

        {/* Info + Avatar Switcher + Voice Controls */}
        <div className="flex-1 min-w-0 w-full space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                {cartoonChar.name} &amp; {companion.name} · {cartoonChar.role}
              </h3>
              <p className="text-[11px] text-slate-300">
                {speaking && !paused
                  ? 'Explaining aloud with live animations'
                  : paused
                  ? 'Lesson voice paused'
                  : expression === 'thinking'
                  ? 'Preparing your personalized explanation...'
                  : `${cartoonChar.specialty} · ${companion.specialty}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCaptions((v) => !v)}
              title={showCaptions ? 'Hide captions' : 'Show captions'}
              className={`inline-flex items-center gap-1 px-2.5 h-7 rounded-lg text-[11px] font-medium border transition-colors ${
                showCaptions
                  ? 'bg-white/15 border-white/30 text-white'
                  : 'border-white/15 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Subtitles className="w-3.5 h-3.5" />
              <span>Captions</span>
            </button>
          </div>

          {/* 4 Teacher Avatars Picker */}
          <div className="flex flex-wrap items-center gap-1.5">
            {TEACHER_COMPANIONS.map((c) => {
              const active = c.id === companion.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCompanion(c.id)}
                  className={`px-2.5 h-7 rounded-lg text-[11px] font-medium border transition-all ${
                    active
                      ? 'bg-white text-slate-900 border-white shadow-xs'
                      : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/15'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {/* Pause / Resume / Replay / Stop Lesson Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {speaking && !paused ? (
              <button
                type="button"
                onClick={onPause}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlayOrResume}
                disabled={!hasAudioScript}
                style={{ backgroundColor: accentHex }}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-white text-xs font-semibold hover:opacity-95 disabled:opacity-40"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{paused ? 'Resume' : 'Listen to Lesson'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onReplay}
              disabled={!hasAudioScript}
              className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium disabled:opacity-35"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay</span>
            </button>

            {(speaking || paused) && (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-medium"
              >
                <VolumeX className="w-3.5 h-3.5" />
                <span>Stop</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Switch among All 25 Cartoon Teachers */}
      <div className="rounded-xl bg-white/95 dark:bg-slate-950/90 p-2.5 text-slate-900 dark:text-slate-100">
        <CartoonCharacterPicker
          selectedId={cartoonChar.id}
          onSelect={(c) => setSelectedCartoonCharacterId(c.id)}
          compact
          label="Cartoon Lesson Teachers (All 25 Characters)"
        />
      </div>

      {/* Live Accessible Captions Bar */}
      {showCaptions && (
        <div
          aria-live="polite"
          className="rounded-xl bg-black/40 border border-white/10 px-3.5 py-2.5 text-xs text-slate-100 leading-relaxed min-h-[42px]"
        >
          {captionText ||
            `${cartoonChar.name} is ready. Ask any question by typing, uploading an image, or tapping the microphone.`}
        </div>
      )}
    </div>
  );
}
