import { TeacherCompanion } from '../data/studioProfiles';

export function TeacherAvatarPortrait({
  companion,
  size = 'md',
  speaking = false,
}: {
  companion: TeacherCompanion;
  size?: 'sm' | 'md' | 'lg';
  speaking?: boolean;
}) {
  const dim =
    size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-20 h-20' : 'w-14 h-14';

  return (
    <div
      className={`relative ${dim} rounded-full overflow-hidden shrink-0 border-2 border-white dark:border-slate-800 shadow-md bg-gradient-to-br ${companion.gradient} flex items-center justify-center ${
        speaking ? 'ring-4 ring-indigo-400/50 animate-pulse' : ''
      }`}
    >
      <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
        {/* Shoulders / Lab Shirt */}
        <path
          d="M12 80 C14 58 26 52 40 52 C54 52 66 58 68 80 Z"
          fill={companion.shirtColor}
        />
        {/* White Lab Coat Collar */}
        <path
          d="M27 53 L40 66 L53 53 L58 80 L22 80 Z"
          fill="#ffffff"
          fillOpacity="0.92"
        />
        <path d="M35 55 L40 66 L45 55 Z" fill={companion.shirtColor} />

        {/* Girl Back Hair */}
        {companion.gender === 'girl' && (
          <ellipse cx="40" cy="36" rx="21" ry="23" fill={companion.hairColor} />
        )}

        {/* Neck */}
        <rect x="35" y="45" width="10" height="10" rx="4" fill={companion.skinTone} />

        {/* Head */}
        <ellipse cx="40" cy="33" rx="15" ry="17" fill={companion.skinTone} />

        {/* Front Hair */}
        {companion.gender === 'boy' ? (
          <path
            d="M24 31 C24 17 33 13 41 13 C50 13 56 18 56 30 C52 24 46 22 40 22 C33 22 28 25 24 31 Z"
            fill={companion.hairColor}
          />
        ) : (
          <path
            d="M23 32 C23 16 32 12 40 12 C49 12 57 17 57 32 C52 24 46 21 40 21 C34 21 28 24 23 32 Z"
            fill={companion.hairColor}
          />
        )}

        {/* Eyes */}
        <circle cx="34.5" cy="33" r="1.9" fill="#0f172a" />
        <circle cx="45.5" cy="33" r="1.9" fill="#0f172a" />
        <circle cx="35.1" cy="32.4" r="0.6" fill="#ffffff" />
        <circle cx="46.1" cy="32.4" r="0.6" fill="#ffffff" />

        {/* Optional Glasses */}
        {companion.glasses && (
          <g stroke="#1e293b" strokeWidth="1.4" fill="none">
            <rect x="29.5" y="29.5" width="9.5" height="7" rx="2.5" />
            <rect x="41" y="29.5" width="9.5" height="7" rx="2.5" />
            <line x1="39" y1="33" x2="41" y2="33" />
          </g>
        )}

        {/* Friendly Smile / Speaking Mouth */}
        {speaking ? (
          <ellipse cx="40" cy="41.5" rx="3.4" ry="2.4" fill="#7f1d1d" />
        ) : (
          <path
            d="M35 40.5 Q40 44.5 45 40.5"
            stroke="#7f1d1d"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </svg>
    </div>
  );
}
