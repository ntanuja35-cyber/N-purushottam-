import React, { useId } from 'react';
import {
  CARTOON_SHEET_HEIGHT,
  CARTOON_SHEET_PATH,
  CARTOON_SHEET_WIDTH,
  CartoonTeacherCharacter,
} from '../data/cartoonCharacters';

interface CartoonCharacterAvatarProps {
  character: CartoonTeacherCharacter;
  mode?: 'portrait' | 'full';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  speaking?: boolean;
  className?: string;
}

export const CartoonCharacterAvatar: React.FC<CartoonCharacterAvatarProps> = ({
  character,
  mode = 'portrait',
  size = 'md',
  speaking = false,
  className = '',
}) => {
  const reactId = useId();
  const box = mode === 'portrait' && character.portraitFocus ? character.portraitFocus : character.crop;
  const clipId = `cartoon-clip-${character.id}-${mode}-${reactId.replace(/:/g, '')}`;

  const dimCls =
    size === 'xs'
      ? 'w-7 h-7'
      : size === 'sm'
      ? 'w-10 h-10'
      : size === 'md'
      ? 'w-14 h-14'
      : size === 'lg'
      ? 'w-24 h-24'
      : 'w-32 h-32 sm:w-36 sm:h-36';

  const shapeCls = mode === 'portrait' ? 'rounded-full' : 'rounded-2xl';

  return (
    <div
      className={`relative ${dimCls} ${shapeCls} overflow-hidden shrink-0 bg-white border-2 border-white dark:border-slate-800 shadow-md flex items-center justify-center transition-transform ${
        speaking ? 'ring-4 ring-amber-400/70 scale-[1.04]' : ''
      } ${className}`}
      title={`${character.name} · ${character.role}`}
    >
      <div
        className={`absolute inset-0 bg-gradient-to-br ${character.gradient} opacity-15 pointer-events-none`}
      />
      <svg
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        preserveAspectRatio="xMidYMid meet"
        className={`w-full h-full relative z-10 select-none ${speaking ? 'animate-bounce' : ''}`}
        style={speaking ? { animationDuration: '1.6s' } : undefined}
        aria-label={character.name}
        role="img"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} />
          </clipPath>
        </defs>
        <image
          href={CARTOON_SHEET_PATH}
          x={0}
          y={0}
          width={CARTOON_SHEET_WIDTH}
          height={CARTOON_SHEET_HEIGHT}
          clipPath={`url(#${clipId})`}
        />
      </svg>
    </div>
  );
};
