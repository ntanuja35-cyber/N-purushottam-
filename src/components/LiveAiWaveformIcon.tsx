interface LiveAiWaveformIconProps {
  className?: string;
}

/**
 * Futuristic 5-bar animated AI Live Waveform symbol used on the top header LIVE AI button.
 */
export function LiveAiWaveformIcon({ className = 'w-4 h-4' }: LiveAiWaveformIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2"
        y="9"
        width="2.6"
        height="6"
        rx="1.3"
        fill="currentColor"
        className="live-ai-bar live-ai-bar-1"
      />
      <rect
        x="6.35"
        y="5.5"
        width="2.6"
        height="13"
        rx="1.3"
        fill="currentColor"
        className="live-ai-bar live-ai-bar-2"
      />
      <rect
        x="10.7"
        y="2.5"
        width="2.6"
        height="19"
        rx="1.3"
        fill="currentColor"
        className="live-ai-bar live-ai-bar-3"
      />
      <rect
        x="15.05"
        y="5.5"
        width="2.6"
        height="13"
        rx="1.3"
        fill="currentColor"
        className="live-ai-bar live-ai-bar-4"
      />
      <rect
        x="19.4"
        y="9"
        width="2.6"
        height="6"
        rx="1.3"
        fill="currentColor"
        className="live-ai-bar live-ai-bar-5"
      />
    </svg>
  );
}
