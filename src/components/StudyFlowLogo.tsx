import React, { useId } from 'react';

interface StudyFlowLogoProps {
  className?: string;
  size?: number;
  accentHex?: string;
}

/**
 * Custom geometric optical-book emblem for StudyFlow AI.
 */
export const StudyFlowLogo: React.FC<StudyFlowLogoProps> = ({
  className = '',
  size = 40,
  accentHex = '#2563eb',
}) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `sfLogoBg-${uid}`;
  const arcId = `sfLogoArc-${uid}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="50%" stopColor={accentHex} />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        <linearGradient id={arcId} x1="18" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="18" fill={`url(#${bgId})`} />
      <rect
        x="4.75"
        y="4.75"
        width="54.5"
        height="54.5"
        rx="17.25"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.5"
      />
      {/* Open stylized pages forming a forward flow chevron */}
      <path
        d="M17 24.5C22 22 27.5 23 32 27.2C36.5 23 42 22 47 24.5V41.5C42 39.2 36.5 40.2 32 44C27.5 40.2 22 39.2 17 41.5V24.5Z"
        fill={`url(#${arcId})`}
        fillOpacity="0.96"
      />
      <path d="M32 27.2V44" stroke="#1e3a8a" strokeWidth="2.2" strokeLinecap="round" />
      {/* Orbit ring accent representing AI & global discovery */}
      <path
        d="M21 19C25.5 14.5 38.5 14.5 43 19"
        stroke="#e0f2fe"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.88"
      />
    </svg>
  );
};
