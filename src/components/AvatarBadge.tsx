import React, { useState } from 'react';
import type { Character } from '../types/world';
import { getCasteRingColor, getInitials, getVisibleCaste } from '../utils/worldLogic';

interface AvatarBadgeProps {
  character: Character;
  gmMode: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  rounded?: 'full' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  xs: 'w-6 h-6 text-[9px]',
  sm: 'w-8 h-8 text-[11px]',
  md: 'w-10 h-10 text-xs',
  lg: 'w-14 h-14 text-base',
  xl: 'w-36 h-36 text-4xl',
};

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  character,
  gmMode,
  size = 'sm',
  rounded = 'full',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const caste = getVisibleCaste(character, gmMode);
  const ringColor = getCasteRingColor(caste);
  const showImage = Boolean(character.avatar) && !imgFailed;

  return (
    <div
      className={`shrink-0 overflow-hidden bg-[#0c1428] flex items-center justify-center font-bold select-none ${
        SIZE_CLASSES[size]
      } ${rounded === 'full' ? 'rounded-full' : 'rounded-xl'} ${className}`}
      style={{
        border: `2px solid ${ringColor}`,
        color: ringColor,
      }}
    >
      {showImage ? (
        <img
          src={character.avatar}
          alt={character.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover block"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span>{getInitials(character.name)}</span>
      )}
    </div>
  );
};
