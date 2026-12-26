import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  titleFallback?: string;
  className?: string;
}

export function ResilientImage({
  src,
  alt,
  titleFallback,
  className = 'w-full h-full object-cover',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 via-slate-50 to-sky-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 p-4 text-center"
      >
        <BookOpen className="w-6 h-6 text-slate-400 dark:text-slate-500" aria-hidden="true" />
        {titleFallback && (
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300 line-clamp-2 max-w-[18ch]">
            {titleFallback}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
